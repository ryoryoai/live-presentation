import { create } from 'zustand'
import type { Song, Service, ServiceItem, SlideData, DisplayInfo, SongVerse, VideoPlaybackState, AudioPlaybackState, TimingEntry, Theme, ScriptureServiceItem, PresentationServiceItem, SongServiceItem } from '../../../shared/types'

const DEFAULT_VIDEO_STATE: VideoPlaybackState = {
  currentTime: 0,
  duration: 0,
  isPlaying: false,
  isLoaded: false,
  volume: 1,
  isLooping: false,
  error: null
}

const DEFAULT_AUDIO_STATE: AudioPlaybackState = {
  currentTime: 0,
  duration: 0,
  isPlaying: false,
  isLoaded: false,
  volume: 1,
  error: null
}

// Convert a song's selected verses into flat slide array
export function songToSlides(song: Song, selectedVerses?: string[]): SlideData[] {
  const verses = selectedVerses
    ? selectedVerses.map((label) => song.verses.find((v) => v.label === label)).filter(Boolean) as SongVerse[]
    : song.verses

  const footer = [song.title, song.author].filter(Boolean).join(' - ')

  return verses.map((verse) => ({
    text: verse.lines.join('\n'),
    footer: footer || undefined,
    background: song.defaultBackground,
    color: '#ffffff',
    fontSize: 64,
    transition: 'fade' as const,
    transitionDuration: 500
  }))
}

// Apply theme properties to slides (3-level override: global → service → song)
function applyThemeToSlides(slides: SlideData[], theme: Theme | null): SlideData[] {
  if (!theme) return slides
  return slides.map((slide) => ({
    ...slide,
    themeId: theme.id,
    themeBackground: slide.themeBackground ?? theme.background,
    themeFontMain: slide.themeFontMain ?? theme.fontMain,
    themeFontFooter: slide.themeFontFooter ?? theme.fontFooter,
    themeAlignMain: slide.themeAlignMain ?? theme.alignMain,
    themeAlignFooter: slide.themeAlignFooter ?? theme.alignFooter,
    themePositionMain: slide.themePositionMain ?? theme.positionMain,
    themePositionFooter: slide.themePositionFooter ?? theme.positionFooter,
    transition: slide.transition ?? theme.transition,
    transitionDuration: slide.transitionDuration ?? theme.transitionDuration
  }))
}

type ViewMode = 'live' | 'songs' | 'services' | 'settings' | 'bible'
type BlankType = 'none' | 'black' | 'logo'

interface AppState {
  // View
  viewMode: ViewMode
  setViewMode: (mode: ViewMode) => void

  // Songs
  songs: Song[]
  setSongs: (songs: Song[]) => void
  loadSongs: () => Promise<void>

  // Services
  services: Service[]
  setServices: (services: Service[]) => void
  loadServices: () => Promise<void>

  // Current service
  currentService: Service | null
  setCurrentService: (service: Service | null) => void

  // Live presentation state
  currentServiceItemIndex: number
  currentSlideIndex: number
  slides: SlideData[]
  isBlank: boolean
  blankType: BlankType
  displayOpen: boolean
  displays: DisplayInfo[]
  selectedDisplayId: number | undefined
  fontSizeAdjust: number

  setCurrentServiceItemIndex: (index: number) => void
  setCurrentSlideIndex: (index: number) => void
  setSlides: (slides: SlideData[]) => void
  setIsBlank: (blank: boolean) => void
  setBlankType: (type: BlankType) => void
  setDisplayOpen: (open: boolean) => void
  setDisplays: (displays: DisplayInfo[]) => void
  setSelectedDisplayId: (id: number | undefined) => void

  // Theme
  currentTheme: Theme | null
  setCurrentTheme: (theme: Theme | null) => void

  // Video playback
  videoPlaybackState: VideoPlaybackState
  setVideoPlaybackState: (state: VideoPlaybackState) => void
  playVideo: () => void
  pauseVideo: () => void
  seekVideo: (time: number) => void
  setVideoVolume: (volume: number) => void
  setVideoLoop: (loop: boolean) => void
  stopVideo: () => void

  // Audio playback
  audioPlaybackState: AudioPlaybackState
  setAudioPlaybackState: (state: AudioPlaybackState) => void
  playAudio: () => void
  pauseAudio: () => void
  seekAudio: (time: number) => void
  setAudioVolume: (volume: number) => void
  stopAudio: () => void

  // Auto-advance
  autoAdvanceEnabled: boolean
  setAutoAdvanceEnabled: (enabled: boolean) => void
  currentTimingData: TimingEntry[]
  setCurrentTimingData: (data: TimingEntry[]) => void

  // Actions
  goToSlide: (index: number) => void
  nextSlide: () => void
  prevSlide: () => void
  goToFirstSlide: () => void
  goToLastSlide: () => void
  nextServiceItem: () => void
  prevServiceItem: () => void
  goToServiceItem: (index: number) => void
  loadServiceItemSlides: (item: ServiceItem, songs: Song[]) => void
  toggleBlank: (type: 'black' | 'logo') => void
  unblank: () => void
  toggleDisplay: () => Promise<void>
  adjustFontSize: (delta: number) => void
  resetFontSize: () => void
}

export const useAppStore = create<AppState>((set, get) => ({
  viewMode: 'live',
  setViewMode: (mode) => set({ viewMode: mode }),

  songs: [],
  setSongs: (songs) => set({ songs }),
  loadSongs: async () => {
    const songs = await window.api.getAllSongs()
    set({ songs })
  },

  services: [],
  setServices: (services) => set({ services }),
  loadServices: async () => {
    const services = await window.api.getAllServices()
    set({ services })
  },

  currentService: null,
  setCurrentService: (service) => set({ currentService: service }),

  currentServiceItemIndex: 0,
  currentSlideIndex: 0,
  slides: [],
  isBlank: false,
  blankType: 'none',
  displayOpen: false,
  displays: [],
  selectedDisplayId: undefined,
  fontSizeAdjust: 0,

  setCurrentServiceItemIndex: (index) => set({ currentServiceItemIndex: index }),
  setCurrentSlideIndex: (index) => set({ currentSlideIndex: index }),
  setSlides: (slides) => set({ slides }),
  setIsBlank: (blank) => set({ isBlank: blank }),
  setBlankType: (type) => set({ blankType: type }),
  setDisplayOpen: (open) => set({ displayOpen: open }),
  setDisplays: (displays) => set({ displays }),
  setSelectedDisplayId: (id) => set({ selectedDisplayId: id }),

  // Theme
  currentTheme: null,
  setCurrentTheme: (theme) => set({ currentTheme: theme }),

  // Video playback
  videoPlaybackState: { ...DEFAULT_VIDEO_STATE },
  setVideoPlaybackState: (state) => set({ videoPlaybackState: state }),
  playVideo: () => window.api.sendVideoCommand({ action: 'play' }),
  pauseVideo: () => window.api.sendVideoCommand({ action: 'pause' }),
  seekVideo: (time) => window.api.sendVideoCommand({ action: 'seek', value: time }),
  setVideoVolume: (volume) => window.api.sendVideoCommand({ action: 'setVolume', value: volume }),
  setVideoLoop: (loop) => window.api.sendVideoCommand({ action: 'setLoop', flag: loop }),
  stopVideo: () => window.api.sendVideoCommand({ action: 'stop' }),

  // Audio playback
  audioPlaybackState: { ...DEFAULT_AUDIO_STATE },
  setAudioPlaybackState: (state) => set({ audioPlaybackState: state }),
  playAudio: () => window.api.sendAudioCommand({ action: 'play' }),
  pauseAudio: () => window.api.sendAudioCommand({ action: 'pause' }),
  seekAudio: (time) => window.api.sendAudioCommand({ action: 'seek', value: time }),
  setAudioVolume: (volume) => window.api.sendAudioCommand({ action: 'setVolume', value: volume }),
  stopAudio: () => window.api.sendAudioCommand({ action: 'stop' }),

  // Auto-advance
  autoAdvanceEnabled: true,
  setAutoAdvanceEnabled: (enabled) => set({ autoAdvanceEnabled: enabled }),
  currentTimingData: [],
  setCurrentTimingData: (data) => set({ currentTimingData: data }),

  goToSlide: (index) => {
    const { slides, isBlank } = get()
    if (index >= 0 && index < slides.length) {
      set({ currentSlideIndex: index })
      window.api.updateSlide(slides[index])
      if (isBlank) {
        set({ isBlank: false })
        window.api.unblankDisplay()
      }
    }
  },

  nextSlide: () => {
    const { currentSlideIndex, slides } = get()
    if (currentSlideIndex < slides.length - 1) {
      get().goToSlide(currentSlideIndex + 1)
    }
  },

  prevSlide: () => {
    const { currentSlideIndex } = get()
    if (currentSlideIndex > 0) {
      get().goToSlide(currentSlideIndex - 1)
    }
  },

  goToFirstSlide: () => {
    const { slides } = get()
    if (slides.length > 0) {
      get().goToSlide(0)
    }
  },

  goToLastSlide: () => {
    const { slides } = get()
    if (slides.length > 0) {
      get().goToSlide(slides.length - 1)
    }
  },

  nextServiceItem: () => {
    const { currentService, currentServiceItemIndex } = get()
    if (!currentService) return
    if (currentServiceItemIndex < currentService.items.length - 1) {
      get().goToServiceItem(currentServiceItemIndex + 1)
    }
  },

  prevServiceItem: () => {
    const { currentServiceItemIndex } = get()
    if (currentServiceItemIndex > 0) {
      get().goToServiceItem(currentServiceItemIndex - 1)
    }
  },

  goToServiceItem: (index) => {
    const { currentService, songs } = get()
    if (!currentService || index < 0 || index >= currentService.items.length) return
    const item = currentService.items[index]
    set({ currentServiceItemIndex: index, currentSlideIndex: 0 })
    get().loadServiceItemSlides(item, songs)
  },

  loadServiceItemSlides: (item, songs) => {
    let slides: SlideData[] = []

    switch (item.type) {
      case 'song': {
        const songItem = item as SongServiceItem
        const song = songs.find((s) => s.id === songItem.songId)
        if (song) {
          slides = songToSlides(song, songItem.selectedVerses)
          // If song has a background video, apply to all slides (muted, looping)
          if (song.videoPath) {
            slides = slides.map(s => ({
              ...s,
              videoPath: song.videoPath,
              videoLoop: true,
              videoVolume: 0
            }))
          }
          // If song service item has audio, apply to all slides
          if (songItem.audioPath) {
            slides = slides.map(s => ({
              ...s,
              audioPath: songItem.audioPath,
              audioAutoPlay: true,
              audioVolume: 1
            }))
          }
          // Store timing data for auto-advance
          set({ currentTimingData: songItem.timingData || [] })
        }
        break
      }
      case 'scripture': {
        const scriptureItem = item as ScriptureServiceItem
        if (scriptureItem.scriptureRefs && scriptureItem.scriptureRefs.length > 0) {
          if (scriptureItem.layout === 'per-verse') {
            // One slide per verse
            for (const ref of scriptureItem.scriptureRefs) {
              const verseLines = ref.text.split('\n')
              for (const line of verseLines) {
                slides.push({
                  text: line,
                  footer: `${ref.bookName} ${ref.chapter}:${ref.verseStart}-${ref.verseEnd} (${ref.bibleName})`,
                  background: '#1a1a2e',
                  color: '#ffffff',
                  fontSize: 48,
                  transition: 'fade',
                  transitionDuration: 500
                })
              }
            }
          } else {
            // Continuous: all verses in one slide per reference
            for (const ref of scriptureItem.scriptureRefs) {
              slides.push({
                text: ref.text,
                footer: `${ref.bookName} ${ref.chapter}:${ref.verseStart}-${ref.verseEnd} (${ref.bibleName})`,
                background: '#1a1a2e',
                color: '#ffffff',
                fontSize: 48,
                transition: 'fade',
                transitionDuration: 500
              })
            }
          }
        } else {
          slides = [{
            text: `${scriptureItem.reference}\n\n${scriptureItem.text}`,
            background: '#1a1a2e',
            color: '#ffffff',
            fontSize: 48,
            transition: 'fade',
            transitionDuration: 500
          }]
        }
        break
      }
      case 'custom':
        slides = item.slides
        break
      case 'presentation': {
        const presItem = item as PresentationServiceItem
        slides = presItem.pages.map((pagePath, i) => ({
          text: '',
          background: `url(file://${pagePath.replace(/\\/g, '/')}) center/contain no-repeat #000`,
          color: '#ffffff',
          fontSize: 48,
          transition: 'fade' as const,
          transitionDuration: 500,
          footer: `${presItem.title} - ${i + 1}/${presItem.pageCount}`
        }))
        break
      }
      case 'media':
        if (item.mediaType === 'video') {
          slides = [{
            text: '',
            background: '#000000',
            color: '#ffffff',
            fontSize: 48,
            transition: 'fade',
            transitionDuration: 500,
            videoPath: item.filePath,
            videoAutoPlay: true,
            videoLoop: item.loop ?? false
          }]
        } else {
          // Image media
          slides = [{
            text: '',
            background: `url(file://${item.filePath.replace(/\\/g, '/')})`,
            color: '#ffffff',
            fontSize: 48,
            transition: 'fade',
            transitionDuration: 500
          }]
        }
        break
    }

    // Clear timing data for non-song items
    if (item.type !== 'song') {
      set({ currentTimingData: [] })
    }

    // Apply current theme to all generated slides
    const { currentTheme } = get()
    slides = applyThemeToSlides(slides, currentTheme)

    set({ slides, currentSlideIndex: 0 })
    if (slides.length > 0) {
      window.api.updateSlide(slides[0])
    }
  },

  toggleBlank: (type) => {
    const { blankType } = get()
    if (blankType === type) {
      // Same type → unblank
      window.api.unblankDisplay()
      set({ isBlank: false, blankType: 'none' })
    } else {
      // Different type or none → blank with specified type
      window.api.blankDisplay(type)
      set({ isBlank: true, blankType: type })
    }
  },

  unblank: () => {
    const { isBlank } = get()
    if (isBlank) {
      window.api.unblankDisplay()
      set({ isBlank: false, blankType: 'none' })
    }
  },

  toggleDisplay: async () => {
    const { displayOpen, selectedDisplayId } = get()
    if (displayOpen) {
      await window.api.closeDisplay()
      set({ displayOpen: false })
    } else {
      await window.api.openDisplay(selectedDisplayId)
      set({ displayOpen: true })
    }
  },

  adjustFontSize: (delta) => {
    set((state) => ({ fontSizeAdjust: state.fontSizeAdjust + delta }))
  },

  resetFontSize: () => {
    set({ fontSizeAdjust: 0 })
  }
}))
