import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import inject from 'light-my-request'
import { createApp } from '../backend/app.js'

const directory = join(process.cwd(), 'verification/api-' + Date.now())
mkdirSync(directory, { recursive: true })
const settings = { databasePath: join(directory, 'test.sqlite'), uploadsPath: join(directory, 'uploads'), seed: false }
const password = 'Povesti-12345'
const person = name => ({ name, phone: '+40 700 000 000', email: name.toLowerCase() + '@vlog.example', password, confirmPassword: password })

function multipart(fields, files = []) {
  const boundary = 'vlog-it-form-boundary'
  const chunks = []
  for (const [name, value] of Object.entries(fields)) chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`))
  for (const file of files) {
    chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${file.field}"; filename="${file.name}"\r\nContent-Type: ${file.type}\r\n\r\n`))
    chunks.push(file.data, Buffer.from('\r\n'))
  }
  chunks.push(Buffer.from(`--${boundary}--\r\n`))
  return { payload: Buffer.concat(chunks), headers: { 'content-type': 'multipart/form-data; boundary=' + boundary } }
}

test('Vlog IT API and database workflow without a listening server', async t => {
  let fixture = createApp(settings)
  t.after(() => fixture.close())
  const call = (method, url, payload, cookie, headers = {}) => inject(fixture.app, { method, url, payload, headers: { host: 'vlog-it.test', ...(cookie ? { cookie } : {}), ...headers } })
  const cookie = response => [].concat(response.headers['set-cookie'] || [])[0].split(';')[0]
  let andrei, maria, first, second, uploadId

  await t.test('Anonymous access is limited and empty lists are valid', async () => {
    assert.equal((await call('GET', '/api/profile')).statusCode, 401)
    assert.equal((await call('POST', '/api/vlogs', { title: 'No access' })).statusCode, 401)
    assert.deepEqual((await call('GET', '/api/vlogs')).json(), [])
    assert.deepEqual((await call('GET', '/api/tags')).json(), [])
    assert.equal((await call('GET', '/api/vlogs/999')).statusCode, 404)
    assert.equal((await call('GET', '/api/unknown')).statusCode, 404)
  })
  await t.test('Registration validates data and stores a password hash', async () => {
    const invalid = person('Andrei')
    invalid.confirmPassword = 'different'
    assert.equal((await call('POST', '/api/auth/register', invalid)).statusCode, 400)
    assert.equal((await call('POST', '/api/auth/register', { ...person('Andrei'), email: 'invalid' })).statusCode, 400)
    const registered = await call('POST', '/api/auth/register', person('Andrei'))
    assert.equal(registered.statusCode, 201)
    assert.equal(registered.json().name, 'Andrei')
    assert.equal(registered.json().password_hash, undefined)
    const stored = fixture.db.prepare('SELECT password_hash FROM users WHERE name = ?').get('Andrei')
    assert.notEqual(stored.password_hash, password)
    assert.ok(stored.password_hash.startsWith('$2'))
    assert.equal((await call('POST', '/api/auth/register', { ...person('Andrei'), email: 'ANDREI@VLOG.EXAMPLE' })).statusCode, 409)
    assert.equal((await call('POST', '/api/auth/register', person('Maria'))).statusCode, 201)
  })
  await t.test('Login returns an HttpOnly cookie and rejects a wrong password', async () => {
    assert.equal((await call('POST', '/api/auth/login', { email: person('Andrei').email, password: 'wrong-password' })).statusCode, 401)
    const response = await call('POST', '/api/auth/login', person('Andrei'))
    assert.equal(response.statusCode, 200)
    andrei = cookie(response)
    assert.ok([].concat(response.headers['set-cookie']).some(value => value.includes('HttpOnly') && value.includes('SameSite=Lax')))
    maria = cookie(await call('POST', '/api/auth/login', person('Maria')))
    assert.equal((await call('GET', '/api/auth/me', undefined, andrei)).json().name, 'Andrei')
    assert.equal((await call('GET', '/api/profile', undefined, maria)).json().user.name, 'Maria')
  })
  await t.test('Cross-origin writes and malformed requests are rejected', async () => {
    assert.equal((await call('POST', '/api/auth/logout', {}, andrei, { origin: 'https://other.example' })).statusCode, 403)
    assert.equal((await call('POST', '/api/auth/login', '{', undefined, { 'content-type': 'application/json' })).statusCode, 400)
    assert.equal((await call('POST', '/api/auth/login', { padding: 'x'.repeat(140000) })).statusCode, 413)
  })
  await t.test('Users create persistent posts with tags', async () => {
    assert.equal((await call('POST', '/api/vlogs', { title: '', description: '' }, andrei)).statusCode, 400)
    const response = await call('POST', '/api/vlogs', { title: 'O zi în oraș', description: 'O plimbare și o poveste.', tags: 'Travel, IT' }, andrei)
    assert.equal(response.statusCode, 201)
    first = response.json().id
    assert.deepEqual(response.json().tags, ['IT', 'Travel'])
    second = (await call('POST', '/api/vlogs', { title: 'Seară de gaming', description: 'O seară cu prietenii.', tags: 'Gaming' }, maria)).json().id
    assert.equal((await call('GET', '/api/profile', undefined, andrei)).json().vlogs.length, 1)
    assert.equal((await call('GET', '/api/profile', undefined, maria)).json().vlogs[0].id, second)
  })
  await t.test('Filters use OR logic, search works, and tag names are searchable', async () => {
    const found = (await call('GET', '/api/vlogs?tags=Travel,Gaming')).json()
    assert.equal(found.length, 2)
    assert.equal((await call('GET', '/api/vlogs?tags=travel')).json()[0].id, first)
    assert.equal((await call('GET', '/api/vlogs?search=GAMING')).json()[0].id, second)
    assert.deepEqual((await call('GET', '/api/tags?search=tra')).json().map(tag => tag.name), ['Travel'])
    assert.deepEqual((await call('GET', '/api/vlogs?search=' + encodeURIComponent("' OR 1=1 --"))).json(), [])
    assert.equal((await call('GET', '/api/vlogs?tags=unknown')).json().length, 0)
  })
  await t.test('Only the owner can edit or delete a post', async () => {
    assert.equal((await call('PUT', '/api/vlogs/' + first, { title: 'Changed', description: 'No' }, maria)).statusCode, 403)
    assert.equal((await call('DELETE', '/api/vlogs/' + first, undefined, maria)).statusCode, 403)
    const response = await call('PUT', '/api/vlogs/' + first, { title: 'O zi în oraș, actualizată', description: 'Povestea completă.', tags: 'Travel, IT, Travel' }, andrei)
    assert.equal(response.statusCode, 200)
    assert.equal(response.json().title, 'O zi în oraș, actualizată')
    assert.deepEqual(response.json().tags, ['IT', 'Travel'])
  })
  await t.test('Likes are unique, persistent and used for the leaderboard', async () => {
    assert.equal((await call('PUT', '/api/vlogs/' + first + '/like', { liked: true })).statusCode, 401)
    assert.equal((await call('PUT', '/api/vlogs/' + first + '/like', { liked: true }, andrei)).json().likes, 1)
    assert.equal((await call('PUT', '/api/vlogs/' + first + '/like', { liked: true }, andrei)).json().likes, 1)
    assert.equal((await call('PUT', '/api/vlogs/' + first + '/like', { liked: true }, maria)).json().likes, 2)
    assert.equal((await call('GET', '/api/vlogs/' + first, undefined, andrei)).json().liked, true)
    assert.equal((await call('GET', '/api/leaderboard')).json()[0].id, first)
    assert.equal((await call('PUT', '/api/vlogs/' + first + '/like', { liked: false }, maria)).json().likes, 1)
    assert.equal((await call('PUT', '/api/vlogs/' + first + '/like', { liked: false }, maria)).json().likes, 1)
    assert.equal((await call('PUT', '/api/vlogs/' + first + '/like', { liked: 'yes' }, maria)).statusCode, 400)
  })
  await t.test('Views are counted without changing likes', async () => {
    const before = (await call('GET', '/api/vlogs/' + first)).json()
    const after = (await call('POST', '/api/vlogs/' + first + '/view')).json()
    assert.equal(after.views, before.views + 1)
    assert.equal(after.likes, before.likes)
  })
  await t.test('Media uploads work and have generated safe names', async () => {
    const form = multipart({ title: 'Vlog cu poză', description: 'Poză din referințe.', tags: 'IT' }, [{ field: 'image', name: '../../photo.jpg', type: 'image/jpeg', data: readFileSync('frontend/public/images/turtle.jpg') }])
    const response = await call('POST', '/api/vlogs', form.payload, andrei, form.headers)
    assert.equal(response.statusCode, 201)
    uploadId = response.json().id
    assert.match(response.json().image, /^\/uploads\/[\da-f-]+\.jpg$/)
    const downloaded = await call('GET', response.json().image)
    assert.equal(downloaded.statusCode, 200)
    assert.deepEqual(downloaded.rawPayload, readFileSync('frontend/public/images/turtle.jpg'))
  })
  await t.test('Invalid or disguised uploads are rejected and cleaned', async () => {
    const before = readdirSync(settings.uploadsPath).sort()
    const badImage = multipart({ title: 'Invalid', description: 'Invalid' }, [{ field: 'image', name: 'fake.jpg', type: 'image/jpeg', data: Buffer.from('<script>invalid</script>') }])
    assert.equal((await call('POST', '/api/vlogs', badImage.payload, andrei, badImage.headers)).statusCode, 400)
    const badType = multipart({ title: 'Invalid', description: 'Invalid' }, [{ field: 'image', name: 'fake.svg', type: 'image/svg+xml', data: Buffer.from('<svg></svg>') }])
    assert.equal((await call('POST', '/api/vlogs', badType.payload, andrei, badType.headers)).statusCode, 400)
    assert.deepEqual(readdirSync(settings.uploadsPath).sort(), before)
  })
  await t.test('User sessions, posts, views and votes survive a database restart', async () => {
    fixture.close()
    fixture = createApp(settings)
    assert.equal((await call('GET', '/api/auth/me', undefined, andrei)).json().name, 'Andrei')
    const vlog = (await call('GET', '/api/vlogs/' + first, undefined, andrei)).json()
    assert.equal(vlog.likes, 1)
    assert.equal(vlog.liked, true)
    assert.equal(vlog.views, 1)
    assert.equal(vlog.title, 'O zi în oraș, actualizată')
  })
  await t.test('Deleting owned posts removes their uploaded media and relations', async () => {
    const image = (await call('GET', '/api/vlogs/' + uploadId)).json().image
    assert.equal((await call('DELETE', '/api/vlogs/' + uploadId, undefined, andrei)).statusCode, 200)
    assert.equal((await call('GET', '/api/vlogs/' + uploadId)).statusCode, 404)
    assert.equal(existsSync(join(settings.uploadsPath, image.split('/').pop())), false)
    assert.equal((await call('DELETE', '/api/vlogs/' + first, undefined, andrei)).statusCode, 200)
    assert.equal(fixture.db.prepare('SELECT COUNT(*) AS count FROM likes WHERE vlog_id = ?').get(first).count, 0)
  })
  await t.test('Logout and expired sessions revoke access', async () => {
    assert.equal((await call('POST', '/api/auth/logout', undefined, andrei)).statusCode, 200)
    assert.equal((await call('GET', '/api/auth/me', undefined, andrei)).statusCode, 401)
    fixture.db.prepare('UPDATE sessions SET expires_at = 0').run()
    assert.equal((await call('GET', '/api/profile', undefined, maria)).statusCode, 401)
  })
})
