import { app } from 'electron'
import { join } from 'path'
import { copyFileSync, mkdirSync, existsSync, unlinkSync, statSync } from 'fs'
import { randomUUID } from 'crypto'
import { extname, basename } from 'path'
import type { VideoMeta } from '../shared/types'
import { getDb } from './database'

const VIDEOS_DIR = 'videos'
const THUMBS_DIR = 'thumbs'

function getVideosDir(): string {
  return join(app.getPath('userData'), VIDEOS_DIR)
}

function getThumbsDir(): string {
  return join(getVideosDir(), THUMBS_DIR)
}

export function ensureVideoDirs(): void {
  const videosDir = getVideosDir()
  const thumbsDir = getThumbsDir()
  if (!existsSync(videosDir)) mkdirSync(videosDir, { recursive: true })
  if (!existsSync(thumbsDir)) mkdirSync(thumbsDir, { recursive: true })
}

const VIDEO_EXTENSIONS = ['.mp4', '.webm', '.mov', '.avi', '.mkv', '.m4v', '.ogv']

function getMimeType(ext: string): string {
  const map: Record<string, string> = {
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.mov': 'video/quicktime',
    '.avi': 'video/x-msvideo',
    '.mkv': 'video/x-matroska',
    '.m4v': 'video/mp4',
    '.ogv': 'video/ogg'
  }
  return map[ext.toLowerCase()] || 'video/mp4'
}

export function isVideoFile(filePath: string): boolean {
  const ext = extname(filePath).toLowerCase()
  return VIDEO_EXTENSIONS.includes(ext)
}

export function importVideoFile(sourcePath: string): VideoMeta {
  ensureVideoDirs()

  const id = randomUUID()
  const originalName = basename(sourcePath)
  const ext = extname(sourcePath).toLowerCase()
  const fileName = `${id}${ext}`
  const filePath = join(getVideosDir(), fileName)

  copyFileSync(sourcePath, filePath)

  const stat = statSync(filePath)
  const mimeType = getMimeType(ext)

  const meta: VideoMeta = {
    id,
    fileName,
    filePath,
    originalName,
    fileSize: stat.size,
    duration: 0,
    width: 0,
    height: 0,
    thumbnailPath: '',
    mimeType,
    sourceType: 'local',
    createdAt: new Date().toISOString()
  }

  saveVideoMeta(meta)
  return meta
}

export function importVideoFromDownload(
  downloadedPath: string,
  originalFileName: string,
  sourceType: 'local' | 'google-drive',
  googleDriveFileId?: string
): VideoMeta {
  ensureVideoDirs()

  const id = randomUUID()
  const ext = extname(originalFileName).toLowerCase() || '.mp4'
  const fileName = `${id}${ext}`
  const filePath = join(getVideosDir(), fileName)

  copyFileSync(downloadedPath, filePath)

  const stat = statSync(filePath)
  const mimeType = getMimeType(ext)

  const meta: VideoMeta = {
    id,
    fileName,
    filePath,
    originalName: originalFileName,
    fileSize: stat.size,
    duration: 0,
    width: 0,
    height: 0,
    thumbnailPath: '',
    mimeType,
    sourceType,
    googleDriveFileId,
    createdAt: new Date().toISOString()
  }

  saveVideoMeta(meta)
  return meta
}

function saveVideoMeta(meta: VideoMeta): void {
  const db = getDb()
  db.prepare(`
    INSERT INTO videos (id, file_name, file_path, original_name, file_size, duration, width, height, thumbnail_path, mime_type, source_type, google_drive_file_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    meta.id, meta.fileName, meta.filePath, meta.originalName, meta.fileSize,
    meta.duration, meta.width, meta.height, meta.thumbnailPath, meta.mimeType,
    meta.sourceType, meta.googleDriveFileId || null, meta.createdAt
  )
}

function rowToVideoMeta(row: Record<string, unknown>): VideoMeta {
  return {
    id: row.id as string,
    fileName: row.file_name as string,
    filePath: row.file_path as string,
    originalName: row.original_name as string,
    fileSize: row.file_size as number,
    duration: row.duration as number,
    width: row.width as number,
    height: row.height as number,
    thumbnailPath: row.thumbnail_path as string,
    mimeType: row.mime_type as string,
    sourceType: row.source_type as 'local' | 'google-drive',
    googleDriveFileId: (row.google_drive_file_id as string) || undefined,
    createdAt: row.created_at as string
  }
}

export function getAllVideos(): VideoMeta[] {
  const db = getDb()
  return db.prepare('SELECT * FROM videos ORDER BY created_at DESC').all()
    .map(r => rowToVideoMeta(r as Record<string, unknown>))
}

export function getVideo(id: string): VideoMeta | null {
  const db = getDb()
  const row = db.prepare('SELECT * FROM videos WHERE id = ?').get(id)
  return row ? rowToVideoMeta(row as Record<string, unknown>) : null
}

export function deleteVideo(id: string): boolean {
  const db = getDb()
  const video = getVideo(id)
  if (!video) return false

  // Delete file from disk
  try {
    if (existsSync(video.filePath)) unlinkSync(video.filePath)
    if (video.thumbnailPath && existsSync(video.thumbnailPath)) unlinkSync(video.thumbnailPath)
  } catch {
    // File may already be deleted
  }

  const result = db.prepare('DELETE FROM videos WHERE id = ?').run(id)
  return result.changes > 0
}
