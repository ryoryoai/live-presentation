import { useEffect, useCallback, useRef, useState } from 'react'
import { useAppStore, songToSlides } from '../stores/appStore'
import VideoControls from './VideoControls'
import AudioControls from './AudioControls'
import { useAutoAdvance } from '../hooks/useAutoAdvance'

export default function LiveView(): JSX.Element {
  const {
    songs, currentService,
    slides, currentSlideIndex, currentServiceItemIndex,
    goToSlide, nextSlide, prevSlide, goToFirstSlide, goToLastSlide,
    nextServiceItem, prevServiceItem,
    goToServiceItem,
    toggleBlank, unblank, toggleDisplay,
    setSlides, loadSongs
  } = useAppStore()

  const searchInputRef = useRef<HTMLInputElement>(null)
  const previewVideoRef = useRef<HTMLVideoElement>(null)

  // Auto-advance hook
  useAutoAdvance()

  // Subscribe to video state updates from display window
  useEffect(() => {
    const unsub = window.api.onVideoState((state) => {
      useAppStore.getState().setVideoPlaybackState(state)
    })
    return unsub
  }, [])

  // Subscribe to audio state updates from display window
  useEffect(() => {
    const unsub = window.api.onAudioState((state) => {
      useAppStore.getState().setAudioPlaybackState(state)
    })
    return unsub
  }, [])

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

  // Keyboard shortcuts (Live mode)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      const tag = (e.target as HTMLElement).tagName
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'

      // Search shortcut works even when not focused on input
      if ((e.key === '/' || (e.ctrlKey && e.key === 'f')) && !isInput) {
        e.preventDefault()
        searchInputRef.current?.focus()
        return
      }

      // Escape: always unblank or blur search input
      if (e.key === 'Escape') {
        e.preventDefault()
        if (isInput) {
          ;(e.target as HTMLElement).blur()
          return
        }
        const { isBlank } = useAppStore.getState()
        if (isBlank) {
          unblank()
        } else {
          toggleBlank('black')
        }
        return
      }

      // All other shortcuts only work outside inputs
      if (isInput) return

      // Ctrl + arrow keys: service item navigation
      if (e.ctrlKey) {
        switch (e.key) {
          case 'ArrowRight':
          case 'ArrowDown':
            e.preventDefault()
            nextServiceItem()
            return
          case 'ArrowLeft':
          case 'ArrowUp':
            e.preventDefault()
            prevServiceItem()
            return
        }
        return
      }

      switch (e.key) {
        // Slide navigation: next
        case 'ArrowRight':
        case 'ArrowDown':
        case ' ':
        case 'PageDown':
          e.preventDefault()
          nextSlide()
          break
        case 'Enter': {
          e.preventDefault()
          const state = useAppStore.getState()
          if (state.currentSlideIndex < state.slides.length - 1) {
            nextSlide()
          } else {
            // Last slide + Enter → next service item
            nextServiceItem()
          }
          break
        }
        // Slide navigation: prev
        case 'ArrowLeft':
        case 'ArrowUp':
        case 'PageUp':
          e.preventDefault()
          prevSlide()
          break
        // Jump to first/last slide
        case 'Home':
          e.preventDefault()
          goToFirstSlide()
          break
        case 'End':
          e.preventDefault()
          goToLastSlide()
          break
        // Number keys: jump to slide 1-9
        case '1': case '2': case '3': case '4': case '5':
        case '6': case '7': case '8': case '9':
          e.preventDefault()
          goToSlide(parseInt(e.key) - 1)
          break
        // Blank controls
        case 'b':
        case 'B':
          e.preventDefault()
          toggleBlank('black')
          break
        case 'l':
        case 'L':
          e.preventDefault()
          toggleBlank('logo')
          break
        // Display ON/OFF
        case 'F5':
          e.preventDefault()
          toggleDisplay()
          break
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [nextSlide, prevSlide, goToFirstSlide, goToLastSlide, nextServiceItem, prevServiceItem, goToSlide, toggleBlank, unblank, toggleDisplay])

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

  // Quick search filter
  const [searchQuery, setSearchQuery] = useState('')
  const filteredSongs = searchQuery
    ? songs.filter((s) => s.title.toLowerCase().includes(searchQuery.toLowerCase()) || s.author.toLowerCase().includes(searchQuery.toLowerCase()))
    : songs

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
            <input
              ref={searchInputRef}
              type="text"
              className="search-input quick-search"
              placeholder="Search... (/ or Ctrl+F)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {filteredSongs.map((song) => (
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
            style={{ background: currentSlide?.videoPath ? '#000' : (currentSlide?.background || '#000') }}
          >
            {currentSlide?.videoPath ? (
              <div className="preview-video-container">
                <video
                  ref={previewVideoRef}
                  src={`file://${currentSlide.videoPath.replace(/\\/g, '/')}`}
                  muted
                  autoPlay
                  loop={currentSlide.videoLoop}
                  style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: 4 }}
                />
                {currentSlide.text && (
                  <p className="preview-video-overlay-text">{currentSlide.text}</p>
                )}
              </div>
            ) : (
              <p className="preview-text">{currentSlide?.text || ''}</p>
            )}
          </div>
          {currentSlide?.videoPath && <VideoControls />}
          {currentSlide?.audioPath && <AudioControls />}
        </div>
        <div className="preview-section">
          <h3 className="preview-label">Next</h3>
          <div
            className="preview-slide next"
            style={{ background: nextSlideData?.videoPath ? '#000' : (nextSlideData?.background || '#333') }}
          >
            {nextSlideData?.videoPath ? (
              <p className="preview-text-small">[Video] {nextSlideData.text || ''}</p>
            ) : (
              <p className="preview-text-small">{nextSlideData?.text || '(End)'}</p>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
