import { app } from 'electron'
import { join, extname } from 'path'
import { copyFileSync, mkdirSync, existsSync, readFileSync, writeFileSync, rmSync } from 'fs'
import { randomUUID } from 'crypto'
import type { PresentationMeta } from '../shared/types'
import { getDb } from './database'

const PRESENTATIONS_DIR = 'presentations'

function getPresentationsDir(): string {
  return join(app.getPath('userData'), PRESENTATIONS_DIR)
}

export function ensurePresentationDirs(): void {
  const dir = getPresentationsDir()
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
}

function savePresentationMeta(meta: PresentationMeta): void {
  const db = getDb()
  db.prepare(`
    INSERT INTO presentations (id, name, source_type, page_count, page_paths, original_path, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    meta.id, meta.name, meta.sourceType, meta.pageCount,
    JSON.stringify(meta.pagePaths), meta.originalPath, meta.createdAt
  )
}

function rowToPresentationMeta(row: Record<string, unknown>): PresentationMeta {
  return {
    id: row.id as string,
    name: row.name as string,
    sourceType: row.source_type as 'images' | 'pdf',
    pageCount: row.page_count as number,
    pagePaths: JSON.parse(row.page_paths as string),
    originalPath: row.original_path as string,
    createdAt: row.created_at as string
  }
}

export function importImages(filePaths: string[], name: string): PresentationMeta {
  ensurePresentationDirs()

  const id = randomUUID()
  const dir = join(getPresentationsDir(), id)
  mkdirSync(dir, { recursive: true })

  const pagePaths: string[] = []
  for (let i = 0; i < filePaths.length; i++) {
    const ext = extname(filePaths[i]).toLowerCase()
    const pageFile = `page-${String(i + 1).padStart(3, '0')}${ext}`
    const destPath = join(dir, pageFile)
    copyFileSync(filePaths[i], destPath)
    pagePaths.push(destPath)
  }

  const meta: PresentationMeta = {
    id,
    name,
    sourceType: 'images',
    pageCount: filePaths.length,
    pagePaths,
    originalPath: filePaths[0],
    createdAt: new Date().toISOString()
  }

  savePresentationMeta(meta)
  return meta
}

export function savePdfPages(pages: Buffer[], name: string, originalPath: string): PresentationMeta {
  ensurePresentationDirs()

  const id = randomUUID()
  const dir = join(getPresentationsDir(), id)
  mkdirSync(dir, { recursive: true })

  const pagePaths: string[] = []
  for (let i = 0; i < pages.length; i++) {
    const pageFile = `page-${String(i + 1).padStart(3, '0')}.png`
    const destPath = join(dir, pageFile)
    writeFileSync(destPath, pages[i])
    pagePaths.push(destPath)
  }

  const meta: PresentationMeta = {
    id,
    name,
    sourceType: 'pdf',
    pageCount: pages.length,
    pagePaths,
    originalPath,
    createdAt: new Date().toISOString()
  }

  savePresentationMeta(meta)
  return meta
}

export function getAllPresentations(): PresentationMeta[] {
  const db = getDb()
  return db.prepare('SELECT * FROM presentations ORDER BY created_at DESC').all()
    .map(r => rowToPresentationMeta(r as Record<string, unknown>))
}

export function getPresentation(id: string): PresentationMeta | null {
  const db = getDb()
  const row = db.prepare('SELECT * FROM presentations WHERE id = ?').get(id)
  return row ? rowToPresentationMeta(row as Record<string, unknown>) : null
}

export function deletePresentation(id: string): boolean {
  const db = getDb()
  const pres = getPresentation(id)
  if (!pres) return false

  // Delete folder from disk
  try {
    const dir = join(getPresentationsDir(), id)
    if (existsSync(dir)) rmSync(dir, { recursive: true })
  } catch {
    // Folder may already be deleted
  }

  const result = db.prepare('DELETE FROM presentations WHERE id = ?').run(id)
  return result.changes > 0
}

export function readPdfFile(filePath: string): Buffer {
  return readFileSync(filePath)
}
