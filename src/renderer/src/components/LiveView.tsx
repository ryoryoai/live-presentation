import { useEffect, useCallback } from 'react'
import { useAppStore, songToSlides } from '../stores/appStore'

export default function LiveView(): JSX.Element {
  const {
    songs, currentService,
    slides, currentSlideIndex, currentServiceItemIndex,
    goToSlide, nextSlide, prevSlide,
    goToServiceItem,
    setSlides, setCurrentService, loadSongs
  } = useAppStore()

  // Load songs and auto-select first song if no service
  useEffect(() => {
    loadSongs().then(() => {
      const { songs: loadedSongs, currentService: svc } = useAppStore.getState()
      if (!svc && loadedSongs.length > 0) {
        const firstSongSlides = songToSlides(loadedSongs[0])
        setSlides(firstSongSlides)
        if (firstSongSlides.length > 0) {
          window.api.updateSlide(firstSongSlides[0])
        }
      }
    })
  }, [loadSongs, setSlides])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA') return
      switch (e.key) {
        case 'ArrowRight':
        case 'ArrowDown':
        case ' ':
          e.preventDefault()
          nextSlide()
          break
        case 'ArrowLeft':
        case 'ArrowUp':
          e.preventDefault()
          prevSlide()
          break
        case 'Escape':
          e.preventDefault()
          {
            const { isBlank, setIsBlank } = useAppStore.getState()
            if (isBlank) {
              window.api.unblankDisplay()
              setIsBlank(false)
            } else {
              window.api.blankDisplay('black')
              setIsBlank(true)
            }
          }
          break
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [nextSlide, prevSlide])

  // Song quick-select (when no service loaded)
  const selectSong = useCallback(
    (songId: string) => {
      const song = songs.find((s) => s.id === songId)
      if (song) {
        const newSlides = songToSlides(song)
        setSlides(newSlides)
        useAppStore.setState({ currentSlideIndex: 0 })
        if (newSlides.length > 0) {
          window.api.updateSlide(newSlides[0])
        }
      }
    },
    [songs, setSlides]
  )

  const currentSlide = slides[currentSlideIndex]
  const nextSlideData = slides[currentSlideIndex + 1]
  const serviceItems = currentService?.items || []

  return (
    <div className="main-content">
      {/* Left panel: Service items or Song list */}
      <aside className="slide-list">
        {currentService ? (
          <>
            <h2 className="panel-title">{currentService.name}</h2>
            {serviceItems.map((item, i) => (
              <button
                key={item.id}
                className={`slide-thumb ${i === currentServiceItemIndex ? 'active' : ''}`}
                onClick={() => goToServiceItem(i)}
                style={{ background: 'var(--bg-tertiary)' }}
              >
                <span className="slide-thumb-text">{item.title}</span>
                <span className="slide-thumb-number">{item.type}</span>
              </button>
            ))}
          </>
        ) : (
          <>
            <h2 className="panel-title">Songs</h2>
            {songs.map((song) => (
              <button
                key={song.id}
                className="slide-thumb"
                onClick={() => selectSong(song.id)}
                style={{ background: song.defaultBackground }}
              >
                <span className="slide-thumb-text">{song.title}</span>
              </button>
            ))}
          </>
        )}
      </aside>

      {/* Center: Slide thumbnails */}
      <div className="slide-grid">
        <h2 className="panel-title">Slides</h2>
        <div className="slide-grid-items">
          {slides.map((slide, i) => (
            <button
              key={i}
              className={`slide-grid-item ${i === currentSlideIndex ? 'active' : ''}`}
              onClick={() => goToSlide(i)}
              style={{ background: slide.background || '#1a1a2e' }}
            >
              <span className="slide-grid-text">{slide.text.split('\n')[0]}</span>
              <span className="slide-grid-number">{i + 1}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Right: Preview */}
      <main className="preview-area">
        <div className="preview-section">
          <h3 className="preview-label">Current</h3>
          <div
            className="preview-slide current"
            style={{ background: currentSlide?.background || '#000' }}
          >
            <p className="preview-text">{currentSlide?.text || ''}</p>
          </div>
        </div>
        <div className="preview-section">
          <h3 className="preview-label">Next</h3>
          <div
            className="preview-slide next"
            style={{ background: nextSlideData?.background || '#333' }}
          >
            <p className="preview-text-small">{nextSlideData?.text || '(End)'}</p>
          </div>
        </div>
      </main>
    </div>
  )
}
