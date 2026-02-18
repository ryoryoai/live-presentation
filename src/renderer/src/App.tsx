import { useEffect } from 'react'
import { useAppStore } from './stores/appStore'
import Toolbar from './components/Toolbar'
import LiveView from './components/LiveView'
import SongListView from './components/SongListView'
import ServiceView from './components/ServiceView'
import SettingsView from './components/SettingsView'
import BibleView from './components/BibleView'
import { useGamepad } from './hooks/useGamepad'

function App(): JSX.Element {
  const {
    viewMode, setViewMode,
    preview, live,
    displayState, displayOpen, fontSizeAdjust,
    adjustFontSize, resetFontSize, toggleDisplay,
    setCurrentTheme
  } = useAppStore()

  // Load global theme on startup
  useEffect(() => {
    ;(async () => {
      const settings = await window.api.getSettings()
      if (settings.globalThemeId) {
        const theme = await window.api.getTheme(settings.globalThemeId)
        if (theme) setCurrentTheme(theme)
      }
    })()
  }, [setCurrentTheme])

  // Global keyboard shortcuts (active in all views)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

      // F1-F4: view switching
      switch (e.key) {
        case 'F1':
          e.preventDefault()
          setViewMode('live')
          return
        case 'F2':
          e.preventDefault()
          setViewMode('songs')
          return
        case 'F3':
          e.preventDefault()
          setViewMode('services')
          return
        case 'F4':
          e.preventDefault()
          setViewMode('settings')
          return
        case 'F6':
          e.preventDefault()
          setViewMode('bible')
          return
      }

      // Ctrl + font size adjustments
      if (e.ctrlKey) {
        switch (e.key) {
          case '=':
          case '+':
            e.preventDefault()
            adjustFontSize(4)
            return
          case '-':
            e.preventDefault()
            adjustFontSize(-4)
            return
          case '0':
            e.preventDefault()
            resetFontSize()
            return
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [setViewMode, adjustFontSize, resetFontSize, toggleDisplay])

  const gamepad = useGamepad()
  const stateLabel = displayState === 'blank' ? 'BLACK' : displayState === 'theme' ? 'THEME' : displayState === 'desktop' ? 'DESKTOP' : 'LIVE'

  return (
    <div className="app">
      <Toolbar />

      {viewMode === 'live' && <LiveView />}
      {viewMode === 'songs' && <SongListView />}
      {viewMode === 'services' && <ServiceView />}
      {viewMode === 'settings' && <SettingsView />}
      {viewMode === 'bible' && <BibleView />}

      <footer className="status-bar">
        <span>Preview {preview.slides.length > 0 ? `${preview.slideIndex + 1}/${preview.slides.length}` : '-/-'}</span>
        <span>Live {live.slides.length > 0 ? `${live.slideIndex + 1}/${live.slides.length}` : '-/-'}</span>
        <span>Display: {displayOpen ? 'ON' : 'OFF'} <kbd>F5</kbd></span>
        <span className={displayState !== 'show' ? 'status-blank' : ''}>{stateLabel}</span>
        {fontSizeAdjust !== 0 && <span>Font: {fontSizeAdjust > 0 ? '+' : ''}{fontSizeAdjust}px</span>}
        {gamepad.connected && (
          <span className="gamepad-indicator">
            <span className="gamepad-dot" />
            {gamepad.controllerName}
          </span>
        )}
        <span className="shortcut-hint">
          <kbd>Tab</kbd> focus | <kbd>←</kbd><kbd>→</kbd> slides | <kbd>B</kbd> black | <kbd>T</kbd> theme | <kbd>D</kbd> desktop | <kbd>F1</kbd>-<kbd>F4</kbd><kbd>F6</kbd> views
        </span>
      </footer>
    </div>
  )
}

export default App
