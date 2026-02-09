import { useState, useEffect } from 'react'
import { useAppStore } from '../stores/appStore'
import type { Theme } from '../../../shared/types'
import ThemeEditor from './ThemeEditor'
import { getBackgroundCSS } from './ThemeEditor'

export default function ThemeList(): JSX.Element {
  const { currentTheme, setCurrentTheme } = useAppStore()
  const [themes, setThemes] = useState<Theme[]>([])
  const [editingTheme, setEditingTheme] = useState<Theme | null | 'new'>(null)

  const loadThemes = async (): Promise<void> => {
    const all = await window.api.getAllThemes()
    setThemes(all)
  }

  useEffect(() => {
    loadThemes()
  }, [])

  const handleSave = async (data: Omit<Theme, 'id' | 'createdAt' | 'updatedAt'>): Promise<void> => {
    if (editingTheme && editingTheme !== 'new') {
      await window.api.updateTheme(editingTheme.id, data)
    } else {
      await window.api.createTheme(data)
    }
    setEditingTheme(null)
    loadThemes()
  }

  const handleDelete = async (id: string): Promise<void> => {
    if (!confirm('Delete this theme?')) return
    await window.api.deleteTheme(id)
    if (currentTheme?.id === id) {
      setCurrentTheme(null)
    }
    loadThemes()
  }

  const handleDuplicate = async (id: string): Promise<void> => {
    const theme = themes.find((t) => t.id === id)
    if (!theme) return
    const newName = prompt('Name for duplicated theme:', `${theme.name} (copy)`)
    if (!newName) return
    await window.api.duplicateTheme(id, newName)
    loadThemes()
  }

  const handleExport = async (id: string): Promise<void> => {
    const path = await window.api.exportTheme(id)
    if (path) alert(`Theme exported to:\n${path}`)
  }

  const handleImport = async (): Promise<void> => {
    const theme = await window.api.importTheme()
    if (theme) loadThemes()
  }

  const handleSetGlobal = async (theme: Theme): Promise<void> => {
    setCurrentTheme(theme)
    await window.api.updateSettings({ globalThemeId: theme.id })
  }

  if (editingTheme) {
    return (
      <ThemeEditor
        theme={editingTheme === 'new' ? null : editingTheme}
        onSave={handleSave}
        onCancel={() => setEditingTheme(null)}
      />
    )
  }

  return (
    <div className="theme-list">
      <div className="list-header">
        <h3>Themes ({themes.length})</h3>
        <div className="list-actions">
          <button className="btn btn-secondary" onClick={handleImport}>Import</button>
          <button className="btn btn-primary" onClick={() => setEditingTheme('new')}>+ New Theme</button>
        </div>
      </div>

      {themes.length === 0 && (
        <p className="theme-empty">No themes yet. Create one to get started.</p>
      )}

      <div className="theme-grid">
        {themes.map((theme) => (
          <div
            key={theme.id}
            className={`theme-card ${currentTheme?.id === theme.id ? 'active' : ''}`}
          >
            <div
              className="theme-card-preview"
              style={{ background: getBackgroundCSS(theme.background) }}
            >
              <span style={{
                color: theme.fontMain.color,
                fontSize: 14,
                fontFamily: theme.fontMain.name,
                fontWeight: theme.fontMain.bold ? 700 : 400
              }}>
                Aa
              </span>
            </div>
            <div className="theme-card-info">
              <span className="theme-card-name">{theme.name}</span>
              {currentTheme?.id === theme.id && <span className="theme-active-badge">Global</span>}
            </div>
            <div className="theme-card-actions">
              <button className="btn-icon" onClick={() => handleSetGlobal(theme)} title="Set as Global">G</button>
              <button className="btn-icon" onClick={() => setEditingTheme(theme)} title="Edit">E</button>
              <button className="btn-icon" onClick={() => handleDuplicate(theme.id)} title="Duplicate">D</button>
              <button className="btn-icon" onClick={() => handleExport(theme.id)} title="Export">X</button>
              <button className="btn-icon danger" onClick={() => handleDelete(theme.id)} title="Delete">x</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
