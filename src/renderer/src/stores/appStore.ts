import { create } from 'zustand'
import type { Song, Service, ServiceItem, SlideData, DisplayInfo, SongVerse, VideoPlaybackState, AudioPlaybackState, TimingEntry, Theme, ScriptureServiceItem, PresentationServiceItem, SongServiceItem, DisplayState, SlideLimits } from '../../../shared/types'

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
  const labels = selectedVerses || song.verses.map((v) => v.label)

  return verses.map((verse, i) => ({
    text: verse.lines.join('\n'),
    footer: footer || undefined,
    background: song.defaultBackground,
    color: '#ffffff',
    fontSize: 64,
    transition: 'fade' as const,
    transitionDuration: 500,
    verseLabel: labels[i]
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

// Pure function: generate slides from a service item (no side effects)
function generateSlidesForItem(item: ServiceItem, songs: Song[], theme: Theme | null): { slides: SlideData[]; timingData: TimingEntry[] } {
  let slides: SlideData[] = []
  let timingData: TimingEntry[] = []

  switch (item.type) {
    case 'song': {
      const songItem = item as SongServiceItem
      const song = songs.find((s) => s.id === songItem.songId)
      if (song) {
        slides = songToSlides(song, songItem.selectedVerses)
        if (song.videoPath) {
          slides = slides.map(s => ({ ...s, videoPath: song.videoPath, videoLoop: true, videoVolume: 0 }))
        }
        if (songItem.audioPath) {
          slides = slides.map(s => ({ ...s, audioPath: songItem.audioPath, audioAutoPlay: true, audioVolume: 1 }))
        }
        timingData = songItem.timingData || []
      }
      break
    }
    case 'scripture': {
      const scriptureItem = item as ScriptureServiceItem
      if (scriptureItem.scriptureRefs && scriptureItem.scriptureRefs.length > 0) {
        if (scriptureItem.layout === 'per-verse') {
          for (const ref of scriptureItem.scriptureRefs) {
            const verseLines = ref.text.split('\n')
            for (const line of verseLines) {
              slides.push({
                text: line,
                footer: `${ref.bookName} ${ref.chapter}:${ref.verseStart}-${ref.verseEnd} (${ref.bibleName})`,
                background: '#1a1a2e', color: '#ffffff', fontSize: 48,
                transition: 'fade', transitionDuration: 500
              })
            }
          }
        } else {
          for (const ref of scriptureItem.scriptureRefs) {
            slides.push({
              text: ref.text,
              footer: `${ref.bookName} ${ref.chapter}:${ref.verseStart}-${ref.verseEnd} (${ref.bibleName})`,
              background: '#1a1a2e', color: '#ffffff', fontSize: 48,
              transition: 'fade', transitionDuration: 500
            })
          }
        }
      } else {
        slides = [{
          text: `${scriptureItem.reference}\n\n${scriptureItem.text}`,
          background: '#1a1a2e', color: '#ffffff', fontSize: 48,
          transition: 'fade', transitionDuration: 500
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
        color: '#ffffff', fontSize: 48, transition: 'fade' as const, transitionDuration: 500,
        footer: `${presItem.title} - ${i + 1}/${presItem.pageCount}`
      }))
      break
    }
    case 'media':
      if (item.mediaType === 'video') {
        slides = [{
          text: '', background: '#000000', color: '#ffffff', fontSize: 48,
          transition: 'fade', transitionDuration: 500,
          videoPath: item.filePath, videoAutoPlay: true, videoLoop: item.loop ?? false
        }]
      } else {
        slides = [{
          text: '', background: `url(file://${item.filePath.replace(/\\/g, '/')})`,
          color: '#ffffff', fontSize: 48, transition: 'fade', transitionDuration: 500
        }]
      }
      break
  }

  slides = applyThemeToSlides(slides, theme)
  return { slides, timingData }
}

type ViewMode = 'live' | 'songs' | 'services' | 'settings' | 'bible'

// Controller state shared between Preview and Live
interface ControllerState {
  slides: SlideData[]
  slideIndex: number
  serviceItemIndex: number
  timingData: TimingEntry[]
}

const DEFAULT_CONTROLLER: ControllerState = {
  slides: [],
  slideIndex: 0,
  serviceItemIndex: -1,
  timingData: []
}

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

  // ---- Preview Controller ----
  preview: ControllerState
  previewServiceItem: (index: number) => void
  previewSlide: (index: number) => void
  previewNextSlide: () => void
  previewPrevSlide: () => void
  previewFirstSlide: () => void
  previewLastSlide: () => void
  previewNextServiceItem: () => void
  previewPrevServiceItem: () => void

  // ---- Live Controller ----
  live: ControllerState
  liveGoToSlide: (index: number) => void
  liveNextSlide: () => void
  livePrevSlide: () => void
  liveFirstSlide: () => void
  liveLastSlide: () => void
  liveNextServiceItem: () => void
  livePrevServiceItem: () => void
  liveGoToServiceItem: (index: number) => void

  // ---- Go Live (Preview → Live) ----
  sendToLive: () => void

  // ---- Display State ----
  displayState: DisplayState
  toggleDisplayState: (state: DisplayState) => void
  focusedController: 'preview' | 'live'
  setFocusedController: (c: 'preview' | 'live') => void

  // SlideLimits
  slideLimits: SlideLimits
  setSlideLimits: (limits: SlideLimits) => void

  // Auto-preview next
  autoPreviewNextEnabled: boolean
  setAutoPreviewNextEnabled: (enabled: boolean) => void

  // Display safety settings (OpenLP-compatible)
  clickLiveSlideToUnblank: boolean
  setClickLiveSlideToUnblank: (v: boolean) => void
  autoUnblank: boolean
  setAutoUnblank: (v: boolean) => void

  // Display management
  displayOpen: boolean
  displays: DisplayInfo[]
  selectedDisplayId: number | undefined
  setDisplayOpen: (open: boolean) => void
  setDisplays: (displays: DisplayInfo[]) => void
  setSelectedDisplayId: (id: number | undefined) => void
  toggleDisplay: () => Promise<void>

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

  // Font
  fontSizeAdjust: number
  adjustFontSize: (delta: number) => void
  resetFontSize: () => void

  // ---- Backward compat aliases (delegate to live) ----
  slides: SlideData[]
  currentSlideIndex: number
  currentServiceItemIndex: number
  isBlank: boolean
  blankType: string
  currentTimingData: TimingEntry[]
  setSlides: (slides: SlideData[]) => void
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

  // ===== Preview Controller =====
  preview: { ...DEFAULT_CONTROLLER },

  previewServiceItem: (index) => {
    const { currentService, songs, currentTheme } = get()
    if (!currentService || index < 0 || index >= currentService.items.length) return
    const item = currentService.items[index]
    const { slides, timingData } = generateSlidesForItem(item, songs, currentTheme)
    set({ preview: { slides, slideIndex: 0, serviceItemIndex: index, timingData } })
  },

  previewSlide: (index) => {
    const { preview } = get()
    if (index >= 0 && index < preview.slides.length) {
      set({ preview: { ...preview, slideIndex: index } })
    }
  },

  previewNextSlide: () => {
    const { preview } = get()
    if (preview.slideIndex < preview.slides.length - 1) {
      set({ preview: { ...preview, slideIndex: preview.slideIndex + 1 } })
    }
  },

  previewPrevSlide: () => {
    const { preview } = get()
    if (preview.slideIndex > 0) {
      set({ preview: { ...preview, slideIndex: preview.slideIndex - 1 } })
    }
  },

  previewFirstSlide: () => {
    const { preview } = get()
    if (preview.slides.length > 0) {
      set({ preview: { ...preview, slideIndex: 0 } })
    }
  },

  previewLastSlide: () => {
    const { preview } = get()
    if (preview.slides.length > 0) {
      set({ preview: { ...preview, slideIndex: preview.slides.length - 1 } })
    }
  },

  previewNextServiceItem: () => {
    const { preview, currentService } = get()
    if (!currentService) return
    if (preview.serviceItemIndex < currentService.items.length - 1) {
      get().previewServiceItem(preview.serviceItemIndex + 1)
    }
  },

  previewPrevServiceItem: () => {
    const { preview } = get()
    if (preview.serviceItemIndex > 0) {
      get().previewServiceItem(preview.serviceItemIndex - 1)
    }
  },

  // ===== Live Controller =====
  live: { ...DEFAULT_CONTROLLER },

  liveGoToSlide: (index) => {
    const { live, displayState, clickLiveSlideToUnblank } = get()
    if (index >= 0 && index < live.slides.length) {
      set({ live: { ...live, slideIndex: index } })
      window.api.updateSlide(live.slides[index])
      if (clickLiveSlideToUnblank && displayState !== 'show') {
        window.api.setDisplayState('show')
        set({ displayState: 'show' })
      }
    }
  },

  liveNextSlide: () => {
    const { live, slideLimits } = get()
    if (live.slideIndex < live.slides.length - 1) {
      get().liveGoToSlide(live.slideIndex + 1)
    } else {
      switch (slideLimits) {
        case 'wrap':
          get().liveGoToSlide(0)
          break
        case 'next':
          get().liveNextServiceItem()
          break
        case 'end':
        default:
          break
      }
    }
  },

  livePrevSlide: () => {
    const { live } = get()
    if (live.slideIndex > 0) {
      get().liveGoToSlide(live.slideIndex - 1)
    }
  },

  liveFirstSlide: () => {
    const { live } = get()
    if (live.slides.length > 0) {
      get().liveGoToSlide(0)
    }
  },

  liveLastSlide: () => {
    const { live } = get()
    if (live.slides.length > 0) {
      get().liveGoToSlide(live.slides.length - 1)
    }
  },

  liveNextServiceItem: () => {
    const { live, currentService } = get()
    if (!currentService) return
    if (live.serviceItemIndex < currentService.items.length - 1) {
      get().liveGoToServiceItem(live.serviceItemIndex + 1)
    }
  },

  livePrevServiceItem: () => {
    const { live } = get()
    if (live.serviceItemIndex > 0) {
      get().liveGoToServiceItem(live.serviceItemIndex - 1)
    }
  },

  liveGoToServiceItem: (index) => {
    const { currentService, songs, currentTheme, autoPreviewNextEnabled } = get()
    if (!currentService || index < 0 || index >= currentService.items.length) return
    const item = currentService.items[index]
    const { slides, timingData } = generateSlidesForItem(item, songs, currentTheme)
    set({ live: { slides, slideIndex: 0, serviceItemIndex: index, timingData } })
    if (slides.length > 0) {
      window.api.updateSlide(slides[0])
    }
    // Auto-unblank (only if setting enabled)
    const { displayState, autoUnblank } = get()
    if (autoUnblank && displayState !== 'show') {
      window.api.setDisplayState('show')
      set({ displayState: 'show' })
    }
    // Auto-preview next item
    if (autoPreviewNextEnabled && index + 1 < currentService.items.length) {
      get().previewServiceItem(index + 1)
    }
  },

  // ===== Go Live =====
  sendToLive: () => {
    const { preview, currentService, autoPreviewNextEnabled } = get()
    if (preview.slides.length === 0) return

    const startIndex = Math.min(Math.max(preview.slideIndex, 0), preview.slides.length - 1)

    set({
      live: {
        slides: [...preview.slides],
        slideIndex: startIndex,
        serviceItemIndex: preview.serviceItemIndex,
        timingData: [...preview.timingData]
      }
    })

    window.api.updateSlide(preview.slides[startIndex])

    // Auto-unblank (only if setting enabled)
    const { displayState, autoUnblank } = get()
    if (autoUnblank && displayState !== 'show') {
      window.api.setDisplayState('show')
      set({ displayState: 'show' })
    }

    // Auto-preview next item
    if (autoPreviewNextEnabled && currentService) {
      const nextIndex = preview.serviceItemIndex + 1
      if (nextIndex < currentService.items.length) {
        get().previewServiceItem(nextIndex)
      }
    }
  },

  // ===== Display State =====
  displayState: 'show',

  toggleDisplayState: (targetState) => {
    const { displayState } = get()
    if (displayState === targetState) {
      window.api.setDisplayState('show')
      set({ displayState: 'show' })
    } else {
      window.api.setDisplayState(targetState)
      set({ displayState: targetState })
    }
  },

  focusedController: 'preview',
  setFocusedController: (c) => set({ focusedController: c }),

  slideLimits: 'end',
  setSlideLimits: (limits) => set({ slideLimits: limits }),

  autoPreviewNextEnabled: true,
  setAutoPreviewNextEnabled: (enabled) => set({ autoPreviewNextEnabled: enabled }),

  clickLiveSlideToUnblank: false,
  setClickLiveSlideToUnblank: (v) => set({ clickLiveSlideToUnblank: v }),

  autoUnblank: false,
  setAutoUnblank: (v) => set({ autoUnblank: v }),

  // Display management
  displayOpen: false,
  displays: [],
  selectedDisplayId: undefined,
  setDisplayOpen: (open) => set({ displayOpen: open }),
  setDisplays: (displays) => set({ displays }),
  setSelectedDisplayId: (id) => set({ selectedDisplayId: id }),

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
  autoAdvanceEnabled: false,
  setAutoAdvanceEnabled: (enabled) => set({ autoAdvanceEnabled: enabled }),

  // Font
  fontSizeAdjust: 0,
  adjustFontSize: (delta) => set((state) => ({ fontSizeAdjust: state.fontSizeAdjust + delta })),
  resetFontSize: () => set({ fontSizeAdjust: 0 }),

  // ===== Backward compat aliases (delegate to live) =====
  get slides() { return get().live.slides },
  get currentSlideIndex() { return get().live.slideIndex },
  get currentServiceItemIndex() { return get().live.serviceItemIndex },
  get isBlank() { return get().displayState !== 'show' },
  get blankType() {
    const ds = get().displayState
    return ds === 'show' ? 'none' : ds === 'blank' ? 'black' : ds
  },
  get currentTimingData() { return get().live.timingData },

  setSlides: (slides) => set({ live: { ...get().live, slides } }),

  goToSlide: (index) => get().liveGoToSlide(index),
  nextSlide: () => get().liveNextSlide(),
  prevSlide: () => get().livePrevSlide(),
  goToFirstSlide: () => get().liveFirstSlide(),
  goToLastSlide: () => get().liveLastSlide(),
  nextServiceItem: () => get().liveNextServiceItem(),
  prevServiceItem: () => get().livePrevServiceItem(),

  goToServiceItem: (index) => get().liveGoToServiceItem(index),

  loadServiceItemSlides: (item, songs) => {
    const { currentTheme } = get()
    const { slides, timingData } = generateSlidesForItem(item, songs, currentTheme)
    set({ live: { ...get().live, slides, slideIndex: 0, timingData } })
  },

  toggleBlank: (type) => {
    const ds = type === 'black' ? 'blank' : 'theme'
    get().toggleDisplayState(ds as DisplayState)
  },

  unblank: () => {
    if (get().displayState !== 'show') {
      window.api.setDisplayState('show')
      set({ displayState: 'show' })
    }
  }
}))
