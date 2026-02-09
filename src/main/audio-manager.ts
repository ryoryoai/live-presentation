import { app } from 'electron'
import { join } from 'path'
import { copyFileSync, mkdirSync, existsSync, readFileSync } from 'fs'
import { randomUUID } from 'crypto'
import { extname, basename } from 'path'
import type { TimingEntry } from '../shared/types'

const AUDIO_DIR = 'audio'

function getAudioDir(): string {
  return join(app.getPath('userData'), AUDIO_DIR)
}

export function ensureAudioDirs(): void {
  const audioDir = getAudioDir()
  if (!existsSync(audioDir)) mkdirSync(audioDir, { recursive: true })
}

const AUDIO_EXTENSIONS = ['.mp3', '.wav', '.ogg', '.m4a', '.flac', '.aac', '.wma']

export function isAudioFile(filePath: string): boolean {
  const ext = extname(filePath).toLowerCase()
  return AUDIO_EXTENSIONS.includes(ext)
}

export function importAudioFile(sourcePath: string): string {
  ensureAudioDirs()

  const id = randomUUID()
  const ext = extname(sourcePath).toLowerCase()
  const fileName = `${id}${ext}`
  const destPath = join(getAudioDir(), fileName)

  copyFileSync(sourcePath, destPath)
  return destPath
}

export function importTimingFile(sourcePath: string): TimingEntry[] {
  const raw = readFileSync(sourcePath, 'utf-8')
  const data = JSON.parse(raw)

  if (!Array.isArray(data)) {
    throw new Error('Timing file must contain a JSON array')
  }

  return data.map((entry: Record<string, unknown>) => {
    if (typeof entry.start !== 'number' || typeof entry.end !== 'number' || typeof entry.text !== 'string') {
      throw new Error('Each timing entry must have start (number), end (number), and text (string)')
    }
    return { start: entry.start, end: entry.end, text: entry.text }
  })
}
