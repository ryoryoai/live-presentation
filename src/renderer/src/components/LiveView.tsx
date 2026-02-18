import { useEffect, useCallback, useRef, useState } from 'react'
import { useAppStore, songToSlides } from '../stores/appStore'
import VideoControls from './VideoControls'
import AudioControls from './AudioControls'
import { useAutoAdvance } from '../hooks/useAutoAdvance'

const VERSE_PREFIX_MAP: Record<string, string> = {
  v: 'V', c: 'C', i: 'I', o: 'O', p: 'P'
}

export default function LiveView(): JSX.Element {
  const {
    songs, currentService,
    preview, live,
    previewServiceItem, previewSlide, previewNextSlide, previewPrevSlide,
    previewFirstSlide, previewLastSlide, previewNextServiceItem, previewPrevServiceItem,
    liveGoToSlide, liveNextSlide, livePrevSlide,
    liveFirstSlide, liveLastSlide, liveNextServiceItem, livePrevServiceItem,
    sendToLive,
    displayState, toggleDisplayState,
    focusedController, setFocusedController,
    toggleDisplay, loadSongs
  } = useAppStore()

  const searchInputRef = useRef<HTMLInputElement>(null)
  const verseKeyBufferRef = useRef<string>('')
  const verseKeyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useAutoAdvance()

  // Subscribe to video/audio state updates
  useEffect(() => {
    const unsubV = window.api.onVideoState((state) => {
      useAppStore.getState().setVideoPlaybackState(state)
    })
    const unsubA = window.api.onAudioState((state) => {
      useAppStore.getState().setAudioPlaybackState(state)
    })
    return () => { unsubV(); unsubA() }
  }, [])

  // Load songs on mount (preview only, no external display change)
  useEffect(() => {
    loadSongs().then(() => {
      const { songs: loadedSongs, currentService: svc } = useAppStore.getState()
      if (!svc && loadedSongs.length > 0) {
        const firstSongSlides = songToSlides(loadedSongs[0])
        useAppStore.setState({
          preview: { slides: firstSongSlides, slideIndex: 0, serviceItemIndex: -1, timingData: [] }
        })
      }
    })
  }, [loadSongs])

  // Verse shortcut handler
  const handleVerseKey = useCallback((key: string): boolean => {
    const lowerKey = key.toLowerCase()

    // If we have a buffered prefix, this keystroke is the number
    if (verseKeyBufferRef.current) {
      const prefix = verseKeyBufferRef.current
      if (verseKeyTimeoutRef.current) clearTimeout(verseKeyTimeoutRef.current)
      verseKeyBufferRef.current = ''

      if (/\d/.test(lowerKey)) {
        const targetLabel = `${prefix}${lowerKey}`
        const state = useAppStore.getState()
        const controller = state.focusedController === 'live' ? state.live : state.preview
        const targetIndex = controller.slides.findIndex(s => s.verseLabel === targetLabel)
        if (targetIndex >= 0) {
          if (state.focusedController === 'live') {
            state.liveGoToSlide(targetIndex)
          } else {
            state.previewSlide(targetIndex)
          }
        }
        return true
      }
      return false
    }

    // Check if this is a verse prefix key
    const prefix = VERSE_PREFIX_MAP[lowerKey]
    if (prefix) {
      verseKeyBufferRef.current = prefix
      verseKeyTimeoutRef.current = setTimeout(() => {
        verseKeyBufferRef.current = ''
      }, 350)
      return true
    }

    return false
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      const tag = (e.target as HTMLElement).tagName
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'

      // Search shortcut
      if ((e.key === '/' || (e.ctrlKey && e.key === 'f')) && !isInput) {
        e.preventDefault()
        searchInputRef.current?.focus()
        return
      }

      // Escape: unblank or blur input
      if (e.key === 'Escape') {
        e.preventDefault()
        if (isInput) {
          ;(e.target as HTMLElement).blur()
          return
        }
        const state = useAppStore.getState()
        if (state.displayState !== 'show') {
          state.toggleDisplayState(state.displayState)
        }
        return
      }

      if (isInput) return

      // Tab: switch focused controller
      if (e.key === 'Tab') {
        e.preventDefault()
        const fc = useAppStore.getState().focusedController
        useAppStore.getState().setFocusedController(fc === 'preview' ? 'live' : 'preview')
        return
      }

      // Verse shortcuts (V+1, C+1 etc.)
      if (handleVerseKey(e.key)) {
        e.preventDefault()
        return
      }

      // Ctrl + arrow: service item navigation in focused controller
      if (e.ctrlKey) {
        const fc = useAppStore.getState().focusedController
        switch (e.key) {
          case 'ArrowRight':
          case 'ArrowDown':
            e.preventDefault()
            fc === 'live' ? liveNextServiceItem() : previewNextServiceItem()
            return
          case 'ArrowLeft':
          case 'ArrowUp':
            e.preventDefault()
            fc === 'live' ? livePrevServiceItem() : previewPrevServiceItem()
            return
        }
        return
      }

      const fc = useAppStore.getState().focusedController

      switch (e.key) {
        // Slide navigation
        case 'ArrowRight':
        case 'ArrowDown':
        case ' ':
        case 'PageDown':
          e.preventDefault()
          fc === 'live' ? liveNextSlide() : previewNextSlide()
          break
        case 'Enter':
          e.preventDefault()
          if (fc === 'preview') {
            sendToLive()
          } else {
            const state = useAppStore.getState()
            if (state.live.slideIndex < state.live.slides.length - 1) {
              liveNextSlide()
            } else {
              liveNextServiceItem()
            }
          }
          break
        case 'ArrowLeft':
        case 'ArrowUp':
        case 'PageUp':
          e.preventDefault()
          fc === 'live' ? livePrevSlide() : previewPrevSlide()
          break
        case 'Home':
          e.preventDefault()
          fc === 'live' ? liveFirstSlide() : previewFirstSlide()
          break
        case 'End':
          e.preventDefault()
          fc === 'live' ? liveLastSlide() : previewLastSlide()
          break
        // Number keys: jump to slide
        case '1': case '2': case '3': case '4': case '5':
        case '6': case '7': case '8': case '9':
          e.preventDefault()
          if (fc === 'live') {
            liveGoToSlide(parseInt(e.key) - 1)
          } else {
            previewSlide(parseInt(e.key) - 1)
          }
          break
        // Display state controls
        case 'b':
        case 'B':
          e.preventDefault()
          toggleDisplayState('blank')
          break
        case 't':
        case 'T':
          e.preventDefault()
          toggleDisplayState('theme')
          break
        case 'd':
        case 'D':
          e.preventDefault()
          toggleDisplayState('desktop')
          break
        case 'F5':
          e.preventDefault()
          toggleDisplay()
          break
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleVerseKey, liveNextSlide, livePrevSlide, liveFirstSlide, liveLastSlide,
    liveNextServiceItem, livePrevServiceItem, liveGoToSlide,
    previewNextSlide, previewPrevSlide, previewFirstSlide, previewLastSlide,
    previewNextServiceItem, previewPrevServiceItem, previewSlide,
    sendToLive, toggleDisplayState, toggleDisplay])

  // Song quick-select (when no service loaded) — loads to Preview only
  const selectSong = useCallback(
    (songId: string) => {
      const song = songs.find((s) => s.id === songId)
      if (song) {
        const newSlides = songToSlides(song)
        useAppStore.setState({
          preview: { slides: newSlides, slideIndex: 0, serviceItemIndex: -1, timingData: [] }
        })
      }
    },
    [songs]
  )

  const [searchQuery, setSearchQuery] = useState('')
  const filteredSongs = searchQuery
    ? songs.filter((s) => s.title.toLowerCase().includes(searchQuery.toLowerCase()) || s.author.toLowerCase().includes(searchQuery.toLowerCase()))
    : songs

  const previewCurrentSlide = preview.slides[preview.slideIndex]
  const liveCurrentSlide = live.slides[live.slideIndex]
  const serviceItems = currentService?.items || []

  return (
    <div className="main-content">
      {/* Left: Service Items / Song list */}
      <aside className="service-panel">
        {currentService ? (
          <>
            <h2 className="panel-title">{currentService.name}</h2>
            {serviceItems.map((item, i) => (
              <button
                key={item.id}
                className={`service-item-btn ${i === preview.serviceItemIndex ? 'preview-active' : ''} ${i === live.serviceItemIndex ? 'live-active' : ''}`}
                onClick={() => previewServiceItem(i)}
                onDoubleClick={() => { previewServiceItem(i); sendToLive() }}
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

      {/* Center-Left: Preview Controller */}
      <section
        className={`controller-panel preview-controller ${focusedController === 'preview' ? 'focused' : ''}`}
        onClick={() => setFocusedController('preview')}
      >
        <div className="controller-header">
          <h2 className="panel-title">Preview</h2>
          <button className="btn btn-primary btn-go-live" onClick={sendToLive} disabled={preview.slides.length === 0}>
            Go Live &gt;&gt;&gt;
          </button>
        </div>
        <div className="controller-slide-list">
          {preview.slides.map((slide, i) => (
            <button
              key={i}
              className={`slide-grid-item ${i === preview.slideIndex ? 'active' : ''}`}
              onClick={() => previewSlide(i)}
            >
              <span className="slide-grid-text">{slide.text.split('\n')[0] || '[Media]'}</span>
              {slide.verseLabel && <span className="verse-label-badge">{slide.verseLabel}</span>}
              <span className="slide-grid-number">{i + 1}</span>
            </button>
          ))}
          {preview.slides.length === 0 && (
            <p className="empty-hint">Click a service item to preview</p>
          )}
        </div>
        <div className="controller-preview">
          <div
            className="preview-slide"
            style={{ background: previewCurrentSlide?.videoPath ? '#000' : (previewCurrentSlide?.background || '#1a1a2e') }}
          >
            <p className="preview-text">{previewCurrentSlide?.text || ''}</p>
          </div>
        </div>
      </section>

      {/* Center-Right: Live Controller */}
      <section
        className={`controller-panel live-controller ${focusedController === 'live' ? 'focused' : ''}`}
        onClick={() => setFocusedController('live')}
      >
        <div className="controller-header">
          <h2 className="panel-title">Live</h2>
          <div className="blank-controls">
            <button
              className={`btn btn-sm ${displayState === 'blank' ? 'btn-warning' : 'btn-secondary'}`}
              onClick={(e) => { e.stopPropagation(); toggleDisplayState('blank') }}
            >Black</button>
            <button
              className={`btn btn-sm ${displayState === 'theme' ? 'btn-warning' : 'btn-secondary'}`}
              onClick={(e) => { e.stopPropagation(); toggleDisplayState('theme') }}
            >Theme</button>
            <button
              className={`btn btn-sm ${displayState === 'desktop' ? 'btn-warning' : 'btn-secondary'}`}
              onClick={(e) => { e.stopPropagation(); toggleDisplayState('desktop') }}
            >Desktop</button>
          </div>
        </div>
        <div className="controller-slide-list">
          {live.slides.map((slide, i) => (
            <button
              key={i}
              className={`slide-grid-item ${i === live.slideIndex ? 'active' : ''}`}
              onClick={() => liveGoToSlide(i)}
            >
              <span className="slide-grid-text">{slide.text.split('\n')[0] || '[Media]'}</span>
              {slide.verseLabel && <span className="verse-label-badge">{slide.verseLabel}</span>}
              <span className="slide-grid-number">{i + 1}</span>
            </button>
          ))}
          {live.slides.length === 0 && (
            <p className="empty-hint">No live content</p>
          )}
        </div>
        <div className="controller-preview">
          <div
            className="preview-slide current"
            style={{ background: liveCurrentSlide?.videoPath ? '#000' : (liveCurrentSlide?.background || '#1a1a2e') }}
          >
            {liveCurrentSlide?.videoPath ? (
              <p className="preview-text">[Video] {liveCurrentSlide.text || ''}</p>
            ) : (
              <p className="preview-text">{liveCurrentSlide?.text || ''}</p>
            )}
          </div>
          {liveCurrentSlide?.videoPath && <VideoControls />}
          {liveCurrentSlide?.audioPath && <AudioControls />}
        </div>
      </section>
    </div>
  )
}
