import { ElectronAPI } from '@electron-toolkit/preload'
import type { Song, Service, SlideData, DisplayInfo, AppSettings } from '../shared/types'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      // Display
      getDisplays: () => Promise<DisplayInfo[]>
      openDisplay: (displayId?: number) => Promise<boolean>
      closeDisplay: () => Promise<boolean>
      updateSlide: (slideData: SlideData) => void
      blankDisplay: (type: 'black' | 'logo') => void
      unblankDisplay: () => void
      onSlideUpdated: (callback: (slideData: SlideData) => void) => () => void
      onBlank: (callback: (type: 'black' | 'logo') => void) => () => void
      onUnblank: (callback: () => void) => () => void

      // Songs
      getAllSongs: () => Promise<Song[]>
      getSong: (id: string) => Promise<Song | null>
      searchSongs: (query: string) => Promise<Song[]>
      createSong: (song: Omit<Song, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Song>
      updateSong: (id: string, data: Partial<Song>) => Promise<Song | null>
      deleteSong: (id: string) => Promise<boolean>

      // Services
      getAllServices: () => Promise<Service[]>
      getService: (id: string) => Promise<Service | null>
      createService: (service: Omit<Service, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Service>
      updateService: (id: string, data: Partial<Service>) => Promise<Service | null>
      deleteService: (id: string) => Promise<boolean>

      // Settings
      getSettings: () => Promise<AppSettings>
      updateSettings: (partial: Partial<AppSettings>) => Promise<AppSettings>

      // Auth
      login: () => Promise<any>
      logout: () => Promise<boolean>
      getSession: () => Promise<any>

      // Cloud Sync
      cloudUploadSong: (songId: string) => Promise<boolean>
      cloudSearchSongs: (query: string) => Promise<Song[]>
      cloudDownloadSong: (songId: string) => Promise<Song | null>
      cloudUploadAll: () => Promise<{ uploaded: number; failed: number }>
    }
  }
}
