import { useCallback, useEffect } from 'react'
import { useAppStore } from '../stores/appStore'

const viewModes: { key: string; label: string }[] = [
  { key: 'live', label: 'Live' },
  { key: 'songs', label: 'Songs' },
  { key: 'services', label: 'Services' },
  { key: 'settings', label: 'Settings' }
]

export default function Toolbar(): JSX.Element {
  const {
    viewMode, setViewMode,
    displays, displayOpen, selectedDisplayId,
    isBlank,
    setDisplays, setDisplayOpen, setSelectedDisplayId, setIsBlank
  } = useAppStore()

  useEffect(() => {
    window.api.getDisplays().then(setDisplays)
  }, [setDisplays])

  const toggleDisplay = useCallback(async () => {
    if (displayOpen) {
      await window.api.closeDisplay()
      setDisplayOpen(false)
    } else {
      await window.api.openDisplay(selectedDisplayId)
      setDisplayOpen(true)
    }
  }, [displayOpen, selectedDisplayId, setDisplayOpen])

  const toggleBlank = useCallback(() => {
    if (isBlank) {
      window.api.unblankDisplay()
      setIsBlank(false)
    } else {
      window.api.blankDisplay('black')
      setIsBlank(true)
    }
  }, [isBlank, setIsBlank])

  return (
    <header className="toolbar">
      <div className="toolbar-nav">
        {viewModes.map((m) => (
          <button
            key={m.key}
            className={`nav-btn ${viewMode === m.key ? 'active' : ''}`}
            onClick={() => setViewMode(m.key as 'live' | 'songs' | 'services' | 'settings')}
          >
            {m.label}
          </button>
        ))}
      </div>
      <div className="toolbar-actions">
        <select
          value={selectedDisplayId ?? ''}
          onChange={(e) => setSelectedDisplayId(e.target.value ? Number(e.target.value) : undefined)}
          className="display-select"
        >
          <option value="">Auto</option>
          {displays.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label} ({d.width}x{d.height}){d.isPrimary ? ' *' : ''}
            </option>
          ))}
        </select>
        <button className={`btn ${displayOpen ? 'btn-danger' : 'btn-primary'}`} onClick={toggleDisplay}>
          {displayOpen ? 'Close' : 'Open Display'}
        </button>
        <button className={`btn ${isBlank ? 'btn-warning' : 'btn-secondary'}`} onClick={toggleBlank}>
          {isBlank ? 'Show' : 'Blank'}
        </button>
      </div>
    </header>
  )
}
