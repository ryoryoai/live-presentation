// One-shot script to register the lyrics video song into the system
import { createRequire } from 'module'
import { join } from 'path'
import { copyFileSync, existsSync, readFileSync } from 'fs'
import { randomUUID } from 'crypto'
import { extname } from 'path'

const require = createRequire(import.meta.url)
const Database = require('better-sqlite3')

const USERDATA = join(process.env.APPDATA, 'live-presentation')
const DB_PATH = join(USERDATA, 'live-presentation.db')
const VIDEOS_DIR = join(USERDATA, 'videos')
const AUDIO_DIR = join(USERDATA, 'audio')

// Source files
const VIDEO_SRC = 'F:\\projects\\lyrics-video\\output\\03_0.5x_1080p.mp4'
const AUDIO_SRC = 'F:\\projects\\lyrics-video\\input\\song.mp3'
const LYRICS_SRC = 'F:\\projects\\lyrics-video\\input\\lyrics.txt'

// 1. Copy video
const videoId = randomUUID()
const videoFileName = `${videoId}.mp4`
const videoDestPath = join(VIDEOS_DIR, videoFileName)
copyFileSync(VIDEO_SRC, videoDestPath)
console.log('Video copied to:', videoDestPath)

// 2. Copy audio
const audioId = randomUUID()
const audioFileName = `${audioId}.mp3`
const audioDestPath = join(AUDIO_DIR, audioFileName)
copyFileSync(AUDIO_SRC, audioDestPath)
console.log('Audio copied to:', audioDestPath)

// 3. Parse lyrics (one line = one verse, skip empty lines)
const lyricsRaw = readFileSync(LYRICS_SRC, 'utf-8')
const lines = lyricsRaw.split('\n').map(l => l.trim()).filter(l => l.length > 0)
console.log(`Parsed ${lines.length} lyrics lines`)

const verses = lines.map((line, i) => ({
  type: 'verse',
  label: `V${i + 1}`,
  lines: [line]
}))

// 4. Create song in database
const db = new Database(DB_PATH)
const songId = randomUUID()
const now = new Date().toISOString()

db.prepare(`
  INSERT INTO songs (id, title, author, copyright, ccli_number, verses, default_background, video_path, video_thumbnail_path)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(
  songId,
  '構想は神様',
  '',
  '',
  '',
  JSON.stringify(verses),
  '#000000',
  videoDestPath,
  null
)
console.log('Song created with id:', songId)

// 5. Insert video meta into videos table
db.prepare(`
  INSERT INTO videos (id, file_name, file_path, original_name, file_size, duration, width, height, thumbnail_path, mime_type, source_type, created_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(
  videoId, videoFileName, videoDestPath, '03_0.5x_1080p.mp4', 0, 0, 0, 0, '', 'video/mp4', 'local', now
)
console.log('Video meta inserted')

// 6. Create service with song item (including audio)
const serviceId = randomUUID()
const songServiceItem = {
  id: randomUUID(),
  type: 'song',
  title: '構想は神様',
  songId: songId,
  selectedVerses: verses.map(v => v.label),
  audioPath: audioDestPath,
  timingData: [] // will be populated by timing recorder
}

db.prepare(`
  INSERT INTO services (id, name, date, items, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?)
`).run(
  serviceId,
  '構想は神様 - Lyrics Video',
  new Date().toISOString().split('T')[0],
  JSON.stringify([songServiceItem]),
  now,
  now
)
console.log('Service created with id:', serviceId)

db.close()
console.log('\nDone! Restart the app or reload to see the changes.')
console.log('Song:', songId)
console.log('Service:', serviceId)
console.log('Audio:', audioDestPath)
console.log('Video:', videoDestPath)
