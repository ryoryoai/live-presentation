import { create } from 'zustand'
import type { Song, Service, ServiceItem, SlideData, DisplayInfo, SongVerse } from '../../../shared/types'

// Convert a song's selected verses into flat slide array
export function songToSlides(song: Song, selectedVerses?: string[]): SlideData[] {
  const verses = selectedVerses
    ? selectedVerses.map((label) => song.verses.find((v) => v.label === label)).filter(Boolean) as SongVerse[]
    : song.verses

  return verses.map((verse) => ({
    text: verse.lines.join('\n'),
    background: song.defaultBackground,
    color: '#ffffff',
    fontSize: 64,
    transition: 'fade' as const,
    transitionDuration: 500
  }))
}

type ViewMode = 'live' | 'songs' | 'services' | 'settings'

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
  displayOpen: boolean
  displays: DisplayInfo[]
  selectedDisplayId: number | undefined

  setCurrentServiceItemIndex: (index: number) => void
  setCurrentSlideIndex: (index: number) => void
  setSlides: (slides: SlideData[]) => void
  setIsBlank: (blank: boolean) => void
  setDisplayOpen: (open: boolean) => void
  setDisplays: (displays: DisplayInfo[]) => void
  setSelectedDisplayId: (id: number | undefined) => void

  // Actions
  goToSlide: (index: number) => void
  nextSlide: () => void
  prevSlide: () => void
  goToServiceItem: (index: number) => void
  loadServiceItemSlides: (item: ServiceItem, songs: Song[]) => void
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
  displayOpen: false,
  displays: [],
  selectedDisplayId: undefined,

  setCurrentServiceItemIndex: (index) => set({ currentServiceItemIndex: index }),
  setCurrentSlideIndex: (index) => set({ currentSlideIndex: index }),
  setSlides: (slides) => set({ slides }),
  setIsBlank: (blank) => set({ isBlank: blank }),
  setDisplayOpen: (open) => set({ displayOpen: open }),
  setDisplays: (displays) => set({ displays }),
  setSelectedDisplayId: (id) => set({ selectedDisplayId: id }),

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
        const song = songs.find((s) => s.id === item.songId)
        if (song) {
          slides = songToSlides(song, item.selectedVerses)
        }
        break
      }
      case 'scripture':
        slides = [{
          text: `${item.reference}\n\n${item.text}`,
          background: '#1a1a2e',
          color: '#ffffff',
          fontSize: 48,
          transition: 'fade',
          transitionDuration: 500
        }]
        break
      case 'custom':
        slides = item.slides
        break
      case 'media':
        slides = [{
          text: item.title,
          background: '#000000',
          color: '#ffffff',
          fontSize: 48,
          transition: 'fade',
          transitionDuration: 500
        }]
        break
    }

    set({ slides, currentSlideIndex: 0 })
    if (slides.length > 0) {
      window.api.updateSlide(slides[0])
    }
  }
}))
