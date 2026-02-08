import Database from 'better-sqlite3'
import { app } from 'electron'
import { join } from 'path'
import { randomUUID } from 'crypto'
import type { Song, Service, AppSettings } from '../shared/types'
import { DEFAULT_SETTINGS } from '../shared/types'

let db: Database.Database | null = null

export function getDb(): Database.Database {
  if (!db) {
    const dbPath = join(app.getPath('userData'), 'live-presentation.db')
    db = new Database(dbPath)
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')
    initTables()
    seedDemoData()
  }
  return db
}

function initTables(): void {
  const d = getDb()

  d.exec(`
    CREATE TABLE IF NOT EXISTS songs (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      author TEXT NOT NULL DEFAULT '',
      copyright TEXT NOT NULL DEFAULT '',
      ccli_number TEXT NOT NULL DEFAULT '',
      verses TEXT NOT NULL DEFAULT '[]',
      default_background TEXT NOT NULL DEFAULT '#1a1a2e',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS services (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      date TEXT NOT NULL DEFAULT (date('now')),
      items TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_songs_title ON songs(title);
    CREATE INDEX IF NOT EXISTS idx_services_date ON services(date);
  `)
}

function seedDemoData(): void {
  const d = getDb()
  const count = d.prepare('SELECT COUNT(*) as count FROM songs').get() as { count: number }
  if (count.count > 0) return

  const demoSongs: Omit<Song, 'createdAt' | 'updatedAt'>[] = [
    {
      id: randomUUID(),
      title: 'Amazing Grace',
      author: 'John Newton',
      copyright: 'Public Domain',
      ccliNumber: '',
      verses: [
        { type: 'verse', label: 'V1', lines: ['Amazing grace how sweet the sound', 'That saved a wretch like me'] },
        { type: 'verse', label: 'V2', lines: ['I once was lost but now am found', 'Was blind but now I see'] },
        { type: 'chorus', label: 'C', lines: ['My chains are gone', 'I\'ve been set free'] },
        { type: 'verse', label: 'V3', lines: ['The Lord has promised good to me', 'His word my hope secures'] }
      ],
      defaultBackground: '#1a1a2e'
    },
    {
      id: randomUUID(),
      title: '大きな愛に',
      author: '',
      copyright: '',
      ccliNumber: '',
      verses: [
        { type: 'verse', label: 'V1', lines: ['大きな愛に 今つつまれて', '感謝と喜びが あふれる'] },
        { type: 'chorus', label: 'C', lines: ['主よ あなたの愛は', '限りなく大きい'] },
        { type: 'verse', label: 'V2', lines: ['すべてのことが', '主の御手のなかに'] }
      ],
      defaultBackground: '#16213e'
    },
    {
      id: randomUUID(),
      title: 'How Great Is Our God',
      author: 'Chris Tomlin',
      copyright: '2004 worshiptogether.com',
      ccliNumber: '4348399',
      verses: [
        { type: 'verse', label: 'V1', lines: ['The splendor of the King', 'Clothed in majesty'] },
        { type: 'chorus', label: 'C', lines: ['How great is our God', 'Sing with me', 'How great is our God'] },
        { type: 'verse', label: 'V2', lines: ['Age to age He stands', 'And time is in His hands'] },
        { type: 'bridge', label: 'B', lines: ['Name above all names', 'Worthy of all praise'] }
      ],
      defaultBackground: '#0f3460'
    }
  ]

  const insert = d.prepare(`
    INSERT INTO songs (id, title, author, copyright, ccli_number, verses, default_background)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `)

  for (const song of demoSongs) {
    insert.run(song.id, song.title, song.author, song.copyright, song.ccliNumber, JSON.stringify(song.verses), song.defaultBackground)
  }
}

// ---- Song CRUD ----

function rowToSong(row: Record<string, unknown>): Song {
  return {
    id: row.id as string,
    title: row.title as string,
    author: row.author as string,
    copyright: row.copyright as string,
    ccliNumber: row.ccli_number as string,
    verses: JSON.parse(row.verses as string),
    defaultBackground: row.default_background as string,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string
  }
}

export function getAllSongs(): Song[] {
  return getDb().prepare('SELECT * FROM songs ORDER BY title').all().map(r => rowToSong(r as Record<string, unknown>))
}

export function getSong(id: string): Song | null {
  const row = getDb().prepare('SELECT * FROM songs WHERE id = ?').get(id)
  return row ? rowToSong(row as Record<string, unknown>) : null
}

export function searchSongs(query: string): Song[] {
  return getDb()
    .prepare('SELECT * FROM songs WHERE title LIKE ? OR author LIKE ? ORDER BY title')
    .all(`%${query}%`, `%${query}%`)
    .map(r => rowToSong(r as Record<string, unknown>))
}

export function createSong(song: Omit<Song, 'id' | 'createdAt' | 'updatedAt'>): Song {
  const id = randomUUID()
  getDb().prepare(`
    INSERT INTO songs (id, title, author, copyright, ccli_number, verses, default_background)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, song.title, song.author, song.copyright, song.ccliNumber, JSON.stringify(song.verses), song.defaultBackground)
  return getSong(id)!
}

export function updateSong(id: string, song: Partial<Omit<Song, 'id' | 'createdAt' | 'updatedAt'>>): Song | null {
  const existing = getSong(id)
  if (!existing) return null

  const updated = { ...existing, ...song }
  getDb().prepare(`
    UPDATE songs SET title = ?, author = ?, copyright = ?, ccli_number = ?, verses = ?, default_background = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(updated.title, updated.author, updated.copyright, updated.ccliNumber, JSON.stringify(updated.verses), updated.defaultBackground, id)
  return getSong(id)
}

export function deleteSong(id: string): boolean {
  const result = getDb().prepare('DELETE FROM songs WHERE id = ?').run(id)
  return result.changes > 0
}

// ---- Service CRUD ----

function rowToService(row: Record<string, unknown>): Service {
  return {
    id: row.id as string,
    name: row.name as string,
    date: row.date as string,
    items: JSON.parse(row.items as string),
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string
  }
}

export function getAllServices(): Service[] {
  return getDb().prepare('SELECT * FROM services ORDER BY date DESC').all().map(r => rowToService(r as Record<string, unknown>))
}

export function getService(id: string): Service | null {
  const row = getDb().prepare('SELECT * FROM services WHERE id = ?').get(id)
  return row ? rowToService(row as Record<string, unknown>) : null
}

export function createService(service: Omit<Service, 'id' | 'createdAt' | 'updatedAt'>): Service {
  const id = randomUUID()
  getDb().prepare(`
    INSERT INTO services (id, name, date, items)
    VALUES (?, ?, ?, ?)
  `).run(id, service.name, service.date, JSON.stringify(service.items))
  return getService(id)!
}

export function updateService(id: string, service: Partial<Omit<Service, 'id' | 'createdAt' | 'updatedAt'>>): Service | null {
  const existing = getService(id)
  if (!existing) return null

  const updated = { ...existing, ...service }
  getDb().prepare(`
    UPDATE services SET name = ?, date = ?, items = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(updated.name, updated.date, JSON.stringify(updated.items), id)
  return getService(id)
}

export function deleteService(id: string): boolean {
  const result = getDb().prepare('DELETE FROM services WHERE id = ?').run(id)
  return result.changes > 0
}

// ---- Settings ----

export function getSettings(): AppSettings {
  const rows = getDb().prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[]
  if (rows.length === 0) return { ...DEFAULT_SETTINGS }

  const settings: Record<string, unknown> = {}
  for (const row of rows) {
    try {
      settings[row.key] = JSON.parse(row.value)
    } catch {
      settings[row.key] = row.value
    }
  }
  return { ...DEFAULT_SETTINGS, ...settings } as AppSettings
}

export function updateSettings(partial: Partial<AppSettings>): AppSettings {
  const upsert = getDb().prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)')
  for (const [key, value] of Object.entries(partial)) {
    upsert.run(key, JSON.stringify(value))
  }
  return getSettings()
}

export function closeDb(): void {
  if (db) {
    db.close()
    db = null
  }
}
