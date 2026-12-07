import express from 'express'
import bcrypt from 'bcryptjs'
import multer from 'multer'
import { randomBytes, randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, openSync, readSync, closeSync, unlinkSync } from 'node:fs'
import { join, resolve, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { openDatabase } from './database.js'

const root = fileURLToPath(new URL('../', import.meta.url))
const text = value => typeof value === 'string' ? value.trim() : ''
const publicUser = user => ({ id: user.id, name: user.name, email: user.email, phone: user.phone })

export function createApp(options = {}) {
  const db = openDatabase(options.databasePath || join(root, 'backend/data/vlog-it.sqlite'), options.seed !== false)
  const uploads = resolve(options.uploadsPath || join(root, 'backend/uploads'))
  mkdirSync(uploads, { recursive: true })
  const app = express()
  app.disable('x-powered-by')
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Frame-Options', 'DENY')
    if (req.path.startsWith('/api/')) res.setHeader('Cache-Control', 'no-store')
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.headers.origin) {
      try {
        if (new URL(req.headers.origin).host !== req.headers.host) return res.status(403).json({ message: 'Această cerere nu este permisă.' })
      } catch {
        return res.status(403).json({ message: 'Origine invalidă.' })
      }
    }
    next()
  })
  app.use(express.json({ limit: '128kb' }))
  app.use('/api', (req, res, next) => {
    req.sessionToken = (req.headers.cookie || '').split(';').map(part => part.trim()).find(part => part.startsWith('vlog_session='))?.slice(13) || ''
    req.user = req.sessionToken ? db.prepare('SELECT users.* FROM users JOIN sessions ON sessions.user_id = users.id WHERE sessions.token = ? AND sessions.expires_at > ?').get(req.sessionToken, Date.now()) : null
    next()
  })

  function requireUser(req, res, next) {
    if (!req.user) return res.status(401).json({ message: 'Autentifică-te pentru a continua.' })
    next()
  }

  function getVlog(id, userId = 0) {
    const vlog = db.prepare(`SELECT vlogs.*, users.name AS author,
      (SELECT COUNT(*) FROM likes WHERE likes.vlog_id = vlogs.id) AS likes,
      EXISTS (SELECT 1 FROM likes WHERE likes.vlog_id = vlogs.id AND likes.user_id = ?) AS liked
      FROM vlogs JOIN users ON users.id = vlogs.user_id WHERE vlogs.id = ?`).get(userId, id)
    if (!vlog) return null
    vlog.tags = db.prepare('SELECT tags.name FROM tags JOIN vlog_tags ON tags.id = vlog_tags.tag_id WHERE vlog_tags.vlog_id = ? ORDER BY tags.name').all(id).map(tag => tag.name)
    vlog.liked = Boolean(vlog.liked)
    return vlog
  }

  function saveTags(id, tags) {
    db.prepare('DELETE FROM vlog_tags WHERE vlog_id = ?').run(id)
    for (const name of tags) {
      db.prepare('INSERT OR IGNORE INTO tags (name) VALUES (?)').run(name)
      const tag = db.prepare('SELECT id FROM tags WHERE name = ?').get(name)
      db.prepare('INSERT OR IGNORE INTO vlog_tags (vlog_id, tag_id) VALUES (?, ?)').run(id, tag.id)
    }
  }

  function removeUpload(url) {
    if (url?.startsWith('/uploads/') && basename(url) === url.slice(9)) {
      const filename = join(uploads, basename(url))
      if (existsSync(filename)) unlinkSync(filename)
    }
  }

  function cleanNewUploads(req) {
    for (const files of Object.values(req.files || {})) for (const file of files) removeUpload('/uploads/' + file.filename)
  }

  const extensions = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'video/mp4': '.mp4', 'video/webm': '.webm' }
  const upload = multer({
    storage: multer.diskStorage({
      destination: uploads,
      filename: (req, file, done) => done(null, randomUUID() + extensions[file.mimetype]),
    }),
    limits: { fileSize: 50 * 1024 * 1024, files: 2, fields: 4, fieldSize: 10000 },
    fileFilter: (req, file, done) => {
      const accepted = extensions[file.mimetype] && ((file.fieldname === 'image' && file.mimetype.startsWith('image/')) || (file.fieldname === 'video' && file.mimetype.startsWith('video/')))
      done(accepted ? null : new Error('Folosește imagini JPG, PNG, WebP sau videoclipuri MP4, WebM.'), Boolean(accepted))
    },
  }).fields([{ name: 'video', maxCount: 1 }, { name: 'image', maxCount: 1 }])

  function validateVlog(req, res, next) {
    const title = text(req.body?.title)
    const description = text(req.body?.description)
    const tags = [...new Set(text(req.body?.tags).split(',').map(tag => tag.trim()).filter(Boolean))]
    let message = ''
    if (!title || title.length > 100 || !description || description.length > 3000) message = 'Completează titlul (maximum 100 de caractere) și descrierea (maximum 3000).'
    if (tags.length > 6 || tags.some(tag => !/^[\p{L}\p{N} _-]{1,25}$/u.test(tag))) message = 'Poți adăuga până la 6 tag-uri, fiecare cu maximum 25 de caractere.'
    for (const files of Object.values(req.files || {})) {
      for (const file of files) {
        const bytes = Buffer.alloc(12)
        const fd = openSync(file.path, 'r')
        readSync(fd, bytes, 0, bytes.length, 0)
        closeSync(fd)
        const valid = file.mimetype === 'image/jpeg' ? bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))
          : file.mimetype === 'image/png' ? bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
          : file.mimetype === 'image/webp' ? bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP'
          : file.mimetype === 'video/mp4' ? bytes.toString('ascii', 4, 8) === 'ftyp'
          : bytes.subarray(0, 4).equals(Buffer.from([26, 69, 223, 163]))
        if (!valid) message = 'Fișierul ales nu are un format media valid.'
      }
    }
    if (message) {
      cleanNewUploads(req)
      return res.status(400).json({ message })
    }
    req.vlogData = { title, description, tags }
    next()
  }

  app.post('/api/auth/register', async (req, res) => {
    const name = text(req.body?.name)
    const phone = text(req.body?.phone)
    const email = text(req.body?.email).toLowerCase()
    const password = req.body?.password
    if (name.length < 2 || name.length > 80 || !/^[+\d ()-]{7,22}$/.test(phone) || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: 'Verifică numele, telefonul și adresa de e-mail.' })
    if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72 || password !== req.body.confirmPassword) return res.status(400).json({ message: 'Parola trebuie să aibă minimum 8 caractere și să fie confirmată corect (maximum 72 de octeți).' })
    if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) return res.status(409).json({ message: 'Există deja un cont cu această adresă de e-mail.' })
    const hash = await bcrypt.hash(password, 10)
    try {
      const result = db.prepare('INSERT INTO users (name, phone, email, password_hash) VALUES (?, ?, ?, ?)').run(name, phone, email, hash)
      res.status(201).json(publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(Number(result.lastInsertRowid))))
    } catch (error) {
      if (error.message.includes('UNIQUE')) return res.status(409).json({ message: 'Există deja un cont cu această adresă de e-mail.' })
      throw error
    }
  })

  app.post('/api/auth/login', async (req, res) => {
    const email = text(req.body?.email).toLowerCase()
    const password = req.body?.password
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email)
    if (!user?.password_hash || typeof password !== 'string' || Buffer.byteLength(password) > 72 || !await bcrypt.compare(password, user.password_hash)) return res.status(401).json({ message: 'E-mail sau parolă incorectă.' })
    const token = randomBytes(32).toString('hex')
    db.prepare('DELETE FROM sessions WHERE expires_at < ? OR token = ?').run(Date.now(), req.sessionToken)
    db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(token, user.id, Date.now() + 30 * 24 * 60 * 60 * 1000)
    res.cookie('vlog_session', token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 30 * 24 * 60 * 60 * 1000, path: '/' })
    res.json(publicUser(user))
  })

  app.post('/api/auth/logout', (req, res) => {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(req.sessionToken)
    res.clearCookie('vlog_session', { path: '/' })
    res.json({ message: 'Te-ai deconectat.' })
  })
  app.get('/api/auth/me', requireUser, (req, res) => res.json(publicUser(req.user)))
  app.get('/api/profile', requireUser, (req, res) => {
    const vlogs = db.prepare('SELECT id FROM vlogs WHERE user_id = ? ORDER BY id DESC').all(req.user.id).map(row => getVlog(row.id, req.user.id))
    res.json({ user: publicUser(req.user), vlogs })
  })

  app.get('/api/tags', (req, res) => {
    const search = text(req.query.search).toLowerCase().slice(0, 100)
    res.json(db.prepare('SELECT id, name FROM tags WHERE lower(name) LIKE ? AND EXISTS (SELECT 1 FROM vlog_tags WHERE vlog_tags.tag_id = tags.id) ORDER BY name').all('%' + search + '%'))
  })
  app.get('/api/leaderboard', (req, res) => {
    const rows = db.prepare('SELECT vlogs.id FROM vlogs LEFT JOIN likes ON likes.vlog_id = vlogs.id GROUP BY vlogs.id ORDER BY COUNT(likes.user_id) DESC, vlogs.views DESC, vlogs.id DESC LIMIT 3').all()
    res.json(rows.map(row => getVlog(row.id, req.user?.id || 0)))
  })
  app.get('/api/vlogs', (req, res) => {
    const search = text(req.query.search).toLowerCase().slice(0, 100)
    const tags = text(req.query.tags).split(',').map(tag => tag.trim().toLowerCase()).filter(Boolean)
    let vlogs = db.prepare('SELECT id FROM vlogs ORDER BY id DESC').all().map(row => getVlog(row.id, req.user?.id || 0))
    if (search) vlogs = vlogs.filter(vlog => [vlog.title, vlog.description, vlog.author].some(value => value.toLowerCase().includes(search)))
    if (tags.length) vlogs = vlogs.filter(vlog => vlog.tags.some(tag => tags.includes(tag.toLowerCase())))
    res.json(vlogs)
  })
  app.get('/api/vlogs/:id', (req, res) => {
    const vlog = getVlog(req.params.id, req.user?.id || 0)
    if (!vlog) return res.status(404).json({ message: 'Vlogul nu a fost găsit.' })
    res.json(vlog)
  })
  app.post('/api/vlogs/:id/view', (req, res) => {
    const result = db.prepare('UPDATE vlogs SET views = views + 1 WHERE id = ?').run(req.params.id)
    if (!result.changes) return res.status(404).json({ message: 'Vlogul nu a fost găsit.' })
    res.json(getVlog(req.params.id, req.user?.id || 0))
  })

  app.post('/api/vlogs', requireUser, upload, validateVlog, (req, res) => {
    const { title, description, tags } = req.vlogData
    const image = req.files?.image?.[0] ? '/uploads/' + req.files.image[0].filename : null
    const video = req.files?.video?.[0] ? '/uploads/' + req.files.video[0].filename : null
    db.exec('BEGIN')
    try {
      const result = db.prepare('INSERT INTO vlogs (user_id, title, description, image, video) VALUES (?, ?, ?, ?, ?)').run(req.user.id, title, description, image, video)
      const id = Number(result.lastInsertRowid)
      saveTags(id, tags)
      db.exec('COMMIT')
      res.status(201).json(getVlog(id, req.user.id))
    } catch (error) {
      db.exec('ROLLBACK')
      cleanNewUploads(req)
      throw error
    }
  })
  function requireOwner(req, res, next) {
    const vlog = getVlog(req.params.id, req.user.id)
    if (!vlog) return res.status(404).json({ message: 'Vlogul nu a fost găsit.' })
    if (vlog.user_id !== req.user.id) return res.status(403).json({ message: 'Poți modifica doar vlogurile tale.' })
    req.ownedVlog = vlog
    next()
  }
  app.put('/api/vlogs/:id', requireUser, requireOwner, upload, validateVlog, (req, res) => {
    const { title, description, tags } = req.vlogData
    const old = req.ownedVlog
    const image = req.files?.image?.[0] ? '/uploads/' + req.files.image[0].filename : old.image
    const video = req.files?.video?.[0] ? '/uploads/' + req.files.video[0].filename : old.video
    db.exec('BEGIN')
    try {
      db.prepare('UPDATE vlogs SET title = ?, description = ?, image = ?, video = ? WHERE id = ?').run(title, description, image, video, old.id)
      saveTags(old.id, tags)
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      cleanNewUploads(req)
      throw error
    }
    if (image !== old.image) removeUpload(old.image)
    if (video !== old.video) removeUpload(old.video)
    res.json(getVlog(old.id, req.user.id))
  })
  app.delete('/api/vlogs/:id', requireUser, requireOwner, (req, res) => {
    db.prepare('DELETE FROM vlogs WHERE id = ?').run(req.ownedVlog.id)
    removeUpload(req.ownedVlog.image)
    removeUpload(req.ownedVlog.video)
    res.json({ message: 'Vlogul a fost șters.' })
  })
  app.put('/api/vlogs/:id/like', requireUser, (req, res) => {
    if (!getVlog(req.params.id)) return res.status(404).json({ message: 'Vlogul nu a fost găsit.' })
    if (typeof req.body?.liked !== 'boolean') return res.status(400).json({ message: 'Alege like sau unlike.' })
    if (req.body.liked) db.prepare('INSERT OR IGNORE INTO likes (vlog_id, user_id) VALUES (?, ?)').run(req.params.id, req.user.id)
    else db.prepare('DELETE FROM likes WHERE vlog_id = ? AND user_id = ?').run(req.params.id, req.user.id)
    res.json(getVlog(req.params.id, req.user.id))
  })
  app.use('/api', (req, res) => res.status(404).json({ message: 'Endpoint-ul nu a fost găsit.' }))
  app.use('/uploads', express.static(uploads, { index: false, dotfiles: 'deny' }))
  app.use(express.static(join(root, 'frontend/dist')))
  app.use((error, req, res, next) => {
    cleanNewUploads(req)
    if (res.headersSent) return next(error)
    if (error instanceof multer.MulterError) return res.status(400).json({ message: error.code === 'LIMIT_FILE_SIZE' ? 'Un fișier poate avea maximum 50 MB.' : 'Verifică fișierele și câmpurile formularului.' })
    if (error.message.startsWith('Folosește')) return res.status(400).json({ message: error.message })
    if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Date JSON invalide.' })
    if (error.type === 'entity.too.large') return res.status(413).json({ message: 'Cererea este prea mare.' })
    console.error('Request failed:', error.message)
    res.status(500).json({ message: 'A apărut o problemă. Încearcă din nou.' })
  })
  return { app, db, close: () => db.close() }
}
