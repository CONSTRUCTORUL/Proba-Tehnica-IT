import * as sqlite from 'node:sqlite'
import { readFileSync, mkdirSync, chmodSync } from 'node:fs'
import { dirname } from 'node:path'

export function openDatabase(filename, seed) {
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true, mode: 0o700 })
  const Database = sqlite.DatabaseSync || sqlite.Database
  const db = new Database(filename)
  if (filename !== ':memory:') chmodSync(filename, 0o600)
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
  db.exec('PRAGMA busy_timeout = 5000')
  if (seed && db.prepare('SELECT COUNT(*) AS count FROM users').get().count === 0) {
    const examples = [
      ['Andrei', 'andrei@vlog.example', 'Assessment Center Vlog IT #1', 'O zi cu echipa, oameni noi și multe povești de la Assessment Center.', '/images/assessment.jpg', ['IT', 'Travel']],
      ['Maria', 'maria@vlog.example', 'Evrika Vlog IT #2', 'Câteva momente de la Evrika, strânse într-un singur vlog.', '/images/evrika.jpg', ['IT', 'Gaming']],
      ['Elena', 'elena@vlog.example', 'Vlog IT de la workshop', 'Ne-am întâlnit la workshop și am învățat lucruri noi împreună.', '/images/workshop.jpg', ['IT', 'Workshop']],
    ]
    for (const [name, email, title, description, image, tags] of examples) {
      const user = db.prepare('INSERT INTO users (name, email, phone) VALUES (?, ?, ?)').run(name, email, '')
      const vlog = db.prepare('INSERT INTO vlogs (user_id, title, description, image) VALUES (?, ?, ?, ?)').run(Number(user.lastInsertRowid), title, description, image)
      for (const tag of tags) {
        db.prepare('INSERT OR IGNORE INTO tags (name) VALUES (?)').run(tag)
        const row = db.prepare('SELECT id FROM tags WHERE name = ?').get(tag)
        db.prepare('INSERT INTO vlog_tags (vlog_id, tag_id) VALUES (?, ?)').run(Number(vlog.lastInsertRowid), row.id)
      }
    }
  }
  return db
}
