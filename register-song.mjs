// register-song.mjs - 「構想は神様」曲・動画・音声・サービス登録スクリプト
import Database from 'better-sqlite3'
import { randomUUID } from 'crypto'
import { copyFileSync, mkdirSync, existsSync, statSync } from 'fs'
import { join, extname } from 'path'

const USER_DATA = join(process.env.APPDATA, 'live-presentation')
const DB_PATH = join(USER_DATA, 'live-presentation.db')
const VIDEOS_DIR = join(USER_DATA, 'videos')
const AUDIO_DIR = join(USER_DATA, 'audio')

// Source files
const VIDEO_SOURCE = 'F:\\projects\\lyrics-video\\output\\03_0.5x_1080p.mp4'
const AUDIO_SOURCE = 'F:\\projects\\lyrics-video\\input\\song.mp3'

// Lyrics: 25 lines in 3 blocks
const LYRICS = `こうそうはかみさま
かんどうはせいれいさま
ほごはみこせいれいさま
われらはてとあしだ
みこころのちをしりぞくだろうか
いわくずれてもかわりはしない
ごてんろっき ふくつのじっせんだ
みことともに ついになしとげた
うつくしく しんぴてき ゆうだいだ
せいち かみさま
しぜんせいでん

こうそうはかみさま
かんどうはせいれいさま
ほごはみこせいれいさま
われらはてとあしだ
みこころのちをしりぞくだろうか
いわくずれてもかわりはしない
ごてんろっき ふくつのじっせんだ
みことともに ついになしとげた
うつくしく しんぴてき ゆうだいだ
せいち かみさま
しぜんせいでん

うぉるみょんどん
さんみのしぜんきゅうでん`

// ---- 1. Copy video file ----
if (!existsSync(VIDEOS_DIR)) mkdirSync(VIDEOS_DIR, { recursive: true })
const videoId = randomUUID()
const videoFileName = `${videoId}.mp4`
const videoFilePath = join(VIDEOS_DIR, videoFileName)
copyFileSync(VIDEO_SOURCE, videoFilePath)
const videoStat = statSync(videoFilePath)
console.log(`Video copied: ${videoFilePath} (${Math.round(videoStat.size / 1024 / 1024)}MB)`)

// ---- 2. Copy audio file ----
if (!existsSync(AUDIO_DIR)) mkdirSync(AUDIO_DIR, { recursive: true })
const audioId = randomUUID()
const audioFileName = `${audioId}.mp3`
const audioFilePath = join(AUDIO_DIR, audioFileName)
copyFileSync(AUDIO_SOURCE, audioFilePath)
console.log(`Audio copied: ${audioFilePath}`)

// ---- 3. Parse lyrics into verses (1 line = 1 verse) ----
const lines = LYRICS.split('\n').filter(line => line.trim() !== '')
const verses = lines.map((line, i) => ({
  type: 'verse',
  label: `V${i + 1}`,
  lines: [line]
}))
console.log(`Parsed ${verses.length} verses`)

// ---- 4. Open DB and insert ----
const db = new Database(DB_PATH)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

// Insert video metadata
db.prepare(`
  INSERT INTO videos (id, file_name, file_path, original_name, file_size, duration, width, height, thumbnail_path, mime_type, source_type, created_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(videoId, videoFileName, videoFilePath, '03_0.5x_1080p.mp4', videoStat.size, 0, 0, 0, '', 'video/mp4', 'local', new Date().toISOString())
console.log(`Video meta inserted: ${videoId}`)

// Insert song (with video_path for background)
const songId = randomUUID()
db.prepare(`
  INSERT INTO songs (id, title, author, copyright, ccli_number, verses, default_background, video_path, video_thumbnail_path)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(songId, '構想は神様', '', '', '', JSON.stringify(verses), '#000000', videoFilePath, null)
console.log(`Song inserted: ${songId} - 構想は神様`)

// Insert service with song item
const serviceId = randomUUID()
const serviceItem = {
  id: randomUUID(),
  type: 'song',
  title: '構想は神様',
  songId: songId,
  selectedVerses: verses.map(v => v.label),
  audioPath: audioFilePath,
  timingData: []
}
const today = new Date().toISOString().split('T')[0]
db.prepare(`
  INSERT INTO services (id, name, date, items)
  VALUES (?, ?, ?, ?)
`).run(serviceId, '構想は神様 - Lyrics Video', today, JSON.stringify([serviceItem]))
console.log(`Service inserted: ${serviceId} - 構想は神様 - Lyrics Video`)

db.close()
console.log('\nDone! All data registered successfully.')
console.log(`  Song ID: ${songId}`)
console.log(`  Service ID: ${serviceId}`)
console.log(`  Video path: ${videoFilePath}`)
console.log(`  Audio path: ${audioFilePath}`)
console.log(`  Verses: ${verses.length} lines`)
