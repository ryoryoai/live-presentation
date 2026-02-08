import { useAppStore } from './stores/appStore'
import Toolbar from './components/Toolbar'
import LiveView from './components/LiveView'
import SongListView from './components/SongListView'
import ServiceView from './components/ServiceView'
import SettingsView from './components/SettingsView'

function App(): JSX.Element {
  const { viewMode, slides, currentSlideIndex, isBlank, displayOpen } = useAppStore()

  return (
    <div className="app">
      <Toolbar />

      {viewMode === 'live' && <LiveView />}
      {viewMode === 'songs' && <SongListView />}
      {viewMode === 'services' && <ServiceView />}
      {viewMode === 'settings' && <SettingsView />}

      <footer className="status-bar">
        <span>Slide {slides.length > 0 ? `${currentSlideIndex + 1} / ${slides.length}` : '- / -'}</span>
        <span>Display: {displayOpen ? 'ON' : 'OFF'}</span>
        <span>{isBlank ? 'BLANK' : 'LIVE'}</span>
        <span className="shortcut-hint">Arrow keys: navigate | Space: next | Esc: blank</span>
      </footer>
    </div>
  )
}

export default App
