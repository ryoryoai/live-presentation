import { ElectronAPI } from '@electron-toolkit/preload'
import type { Song, Service, SlideData, DisplayInfo, AppSettings, VideoCommand, VideoPlaybackState, VideoMeta, AudioCommand, AudioPlaybackState, TimingEntry, BibleMeta, BibleBook, BibleVerse, ScriptureReference, Theme, PresentationMeta } from '../shared/types'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      // Shell
      openExternal: (url: string) => Promise<boolean>

      // Display
      getDisplays: () => Promise<DisplayInfo[]>
      openDisplay: (displayId?: number) => Promise<boolean>
      closeDisplay: () => Promise<boolean>
      updateSlide: (slideData: SlideData) => void
      blankDisplay: (type: 'black' | 'logo') => void
      unblankDisplay: () => void
      setDisplayState: (state: string) => void
      onDisplayState: (callback: (state: string) => void) => () => void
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
      login: () => Promise<unknown>
      logout: () => Promise<boolean>
      getSession: () => Promise<unknown>

      // Cloud Sync
      cloudUploadSong: (songId: string) => Promise<boolean>
      cloudSearchSongs: (query: string) => Promise<Song[]>
      cloudDownloadSong: (songId: string) => Promise<Song | null>
      cloudUploadAll: () => Promise<{ uploaded: number; failed: number }>

      // Audio playback (bidirectional)
      sendAudioCommand: (command: AudioCommand) => void
      onAudioCommand: (callback: (command: AudioCommand) => void) => () => void
      sendAudioState: (state: AudioPlaybackState) => void
      onAudioState: (callback: (state: AudioPlaybackState) => void) => () => void

      // Audio file management
      importAudioFile: (sourcePath: string) => Promise<string>
      importTimingFile: (sourcePath: string) => Promise<TimingEntry[]>
      showOpenAudioDialog: () => Promise<string | null>
      showOpenTimingDialog: () => Promise<string | null>

      // Video playback (bidirectional)
      sendVideoCommand: (command: VideoCommand) => void
      onVideoCommand: (callback: (command: VideoCommand) => void) => () => void
      sendVideoState: (state: VideoPlaybackState) => void
      onVideoState: (callback: (state: VideoPlaybackState) => void) => () => void

      // Video file management
      importVideoFile: (sourcePath: string) => Promise<VideoMeta>
      getAllVideos: () => Promise<VideoMeta[]>
      deleteVideo: (id: string) => Promise<boolean>
      showOpenVideoDialog: () => Promise<string | null>

      // Google Drive
      downloadDriveVideo: (urlOrId: string) => Promise<VideoMeta>
      onDriveDownloadProgress: (callback: (progress: { downloaded: number; total: number }) => void) => () => void

      // Bible
      getAllBibles: () => Promise<BibleMeta[]>
      getBible: (id: string) => Promise<BibleMeta | null>
      deleteBible: (id: string) => Promise<boolean>
      getBibleBooks: (bibleId: string) => Promise<BibleBook[]>
      getBibleChapters: (bibleId: string, bookId: number) => Promise<number>
      getBibleVerses: (bibleId: string, bookId: number, chapter: number, verseStart?: number, verseEnd?: number) => Promise<BibleVerse[]>
      searchBibleText: (bibleId: string, query: string) => Promise<BibleVerse[]>
      searchBibleReference: (text: string, bibleId: string) => Promise<ScriptureReference[]>
      importBibleCSV: (booksFile: string, versesFile: string, name: string, language: string) => Promise<BibleMeta>
      importBibleZefania: (xmlFile: string) => Promise<BibleMeta>
      showBibleImportDialog: (type: 'csv-books' | 'csv-verses' | 'zefania') => Promise<string | null>

      // Themes
      getAllThemes: () => Promise<Theme[]>
      getTheme: (id: string) => Promise<Theme | null>
      createTheme: (theme: Omit<Theme, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Theme>
      updateTheme: (id: string, data: Partial<Theme>) => Promise<Theme | null>
      deleteTheme: (id: string) => Promise<boolean>
      duplicateTheme: (id: string, newName: string) => Promise<Theme | null>
      exportTheme: (id: string) => Promise<string | null>
      importTheme: () => Promise<Theme | null>
      showThemeImageDialog: () => Promise<string | null>
      copyThemeBackground: (sourcePath: string, themeId: string) => Promise<string>

      // Presentations
      importPresentationImages: (filePaths: string[], name: string) => Promise<PresentationMeta>
      savePresentationPdfPages: (pages: ArrayBuffer[], name: string, originalPath: string) => Promise<PresentationMeta>
      getAllPresentations: () => Promise<PresentationMeta[]>
      getPresentation: (id: string) => Promise<PresentationMeta | null>
      deletePresentation: (id: string) => Promise<boolean>
      showPresentationImageDialog: () => Promise<string[] | null>
      showPresentationPdfDialog: () => Promise<string | null>
      readPdfFile: (filePath: string) => Promise<Buffer>
    }
  }
}
