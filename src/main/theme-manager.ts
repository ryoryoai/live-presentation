import { app } from 'electron'
import { join } from 'path'
import { existsSync, mkdirSync, copyFileSync, readFileSync, writeFileSync, rmSync } from 'fs'
import { randomUUID } from 'crypto'
import { getDb } from './database'
import type { Theme } from '../shared/types'
import { DEFAULT_THEME_BACKGROUND, DEFAULT_THEME_FONT, DEFAULT_THEME_FONT_FOOTER } from '../shared/types'

function getThemesDir(): string {
  return join(app.getPath('userData'), 'themes')
}

export function ensureThemeDirs(): void {
  const dir = getThemesDir()
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true })
  }
}

function createDefaultTheme(): Theme {
  return {
    id: '',
    name: '',
    background: { ...DEFAULT_THEME_BACKGROUND },
    fontMain: { ...DEFAULT_THEME_FONT },
    fontFooter: { ...DEFAULT_THEME_FONT_FOOTER },
    positionMain: { x: 0, y: 0, width: 100, height: 80, useDefault: true },
    positionFooter: { x: 0, y: 85, width: 100, height: 10, useDefault: true },
    alignMain: { horizontal: 'center', vertical: 'middle' },
    alignFooter: { horizontal: 'center', vertical: 'bottom' },
    transition: 'fade',
    transitionDuration: 500,
    createdAt: '',
    updatedAt: ''
  }
}

function rowToTheme(row: Record<string, unknown>): Theme {
  const data = JSON.parse(row.data as string) as Partial<Theme>
  const base = createDefaultTheme()
  return {
    ...base,
    ...data,
    id: row.id as string,
    name: (row as Record<string, string>).name ?? data.name ?? '',
    background: { ...base.background, ...(data.background ?? {}) },
    fontMain: { ...base.fontMain, ...(data.fontMain ?? {}) },
    fontFooter: { ...base.fontFooter, ...(data.fontFooter ?? {}) },
    positionMain: { ...base.positionMain, ...(data.positionMain ?? {}) },
    positionFooter: { ...base.positionFooter, ...(data.positionFooter ?? {}) },
    alignMain: { ...base.alignMain, ...(data.alignMain ?? {}) },
    alignFooter: { ...base.alignFooter, ...(data.alignFooter ?? {}) },
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string
  }
}

export function getAllThemes(): Theme[] {
  return getDb()
    .prepare('SELECT * FROM themes ORDER BY name')
    .all()
    .map((r) => rowToTheme(r as Record<string, unknown>))
}

export function getTheme(id: string): Theme | null {
  const row = getDb().prepare('SELECT * FROM themes WHERE id = ?').get(id)
  return row ? rowToTheme(row as Record<string, unknown>) : null
}

export function createTheme(theme: Omit<Theme, 'id' | 'createdAt' | 'updatedAt'>): Theme {
  const id = randomUUID()
  const data = JSON.stringify(theme)
  getDb()
    .prepare('INSERT INTO themes (id, name, data) VALUES (?, ?, ?)')
    .run(id, theme.name, data)
  ensureThemeDir(id)
  return getTheme(id)!
}

export function updateTheme(
  id: string,
  theme: Partial<Omit<Theme, 'id' | 'createdAt' | 'updatedAt'>>
): Theme | null {
  const existing = getTheme(id)
  if (!existing) return null

  const merged = {
    ...existing,
    ...theme,
    background: { ...existing.background, ...(theme.background ?? {}) },
    fontMain: { ...existing.fontMain, ...(theme.fontMain ?? {}) },
    fontFooter: { ...existing.fontFooter, ...(theme.fontFooter ?? {}) },
    positionMain: { ...existing.positionMain, ...(theme.positionMain ?? {}) },
    positionFooter: { ...existing.positionFooter, ...(theme.positionFooter ?? {}) },
    alignMain: { ...existing.alignMain, ...(theme.alignMain ?? {}) },
    alignFooter: { ...existing.alignFooter, ...(theme.alignFooter ?? {}) }
  }

  const data = JSON.stringify(merged)
  getDb()
    .prepare("UPDATE themes SET name = ?, data = ?, updated_at = datetime('now') WHERE id = ?")
    .run(merged.name, data, id)
  return getTheme(id)
}

export function deleteTheme(id: string): boolean {
  const result = getDb().prepare('DELETE FROM themes WHERE id = ?').run(id)
  // Clean up theme directory
  const themeDir = join(getThemesDir(), id)
  if (existsSync(themeDir)) {
    rmSync(themeDir, { recursive: true, force: true })
  }
  return result.changes > 0
}

export function duplicateTheme(id: string, newName: string): Theme | null {
  const existing = getTheme(id)
  if (!existing) return null

  const { id: _id, createdAt: _c, updatedAt: _u, ...themeData } = existing
  return createTheme({ ...themeData, name: newName })
}

export function exportTheme(id: string): string | null {
  const theme = getTheme(id)
  if (!theme) return null

  const exportDir = join(app.getPath('temp'), 'live-presentation-themes')
  if (!existsSync(exportDir)) {
    mkdirSync(exportDir, { recursive: true })
  }

  const filePath = join(exportDir, `${theme.name.replace(/[^a-zA-Z0-9_-]/g, '_')}.json`)
  writeFileSync(filePath, JSON.stringify(theme, null, 2), 'utf8')
  return filePath
}

export function importTheme(filePath: string): Theme {
  const content = readFileSync(filePath, 'utf8')
  const data = JSON.parse(content) as Theme
  const { id: _id, createdAt: _c, updatedAt: _u, ...themeData } = data
  // Avoid name collision
  let name = themeData.name
  const existing = getDb()
    .prepare('SELECT COUNT(*) as count FROM themes WHERE name = ?')
    .get(name) as { count: number }
  if (existing.count > 0) {
    name = `${name} (imported)`
  }
  return createTheme({ ...themeData, name })
}

export function copyBackgroundFile(sourcePath: string, themeId: string): string {
  ensureThemeDir(themeId)
  const ext = sourcePath.split('.').pop() || 'png'
  const destName = `bg_${Date.now()}.${ext}`
  const destPath = join(getThemesDir(), themeId, destName)
  copyFileSync(sourcePath, destPath)
  return destPath
}

function ensureThemeDir(themeId: string): void {
  const dir = join(getThemesDir(), themeId)
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true })
  }
}
