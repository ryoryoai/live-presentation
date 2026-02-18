import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type { Song, Service, SlideData, DisplayInfo, AppSettings, VideoCommand, VideoPlaybackState, VideoMeta, AudioCommand, AudioPlaybackState, TimingEntry, BibleMeta, BibleBook, BibleVerse, ScriptureReference, Theme, PresentationMeta } from '../shared/types'

const api = {
  // Shell
  openExternal: (url: string): Promise<boolean> => ipcRenderer.invoke('shell:openExternal', url),

  // Display management
  getDisplays: (): Promise<DisplayInfo[]> => ipcRenderer.invoke('displays:getAll'),
  openDisplay: (displayId?: number): Promise<boolean> => ipcRenderer.invoke('display:open', displayId),
  closeDisplay: (): Promise<boolean> => ipcRenderer.invoke('display:close'),
  updateSlide: (slideData: SlideData): void => ipcRenderer.send('display:update-slide', slideData),
  blankDisplay: (type: 'black' | 'logo'): void => ipcRenderer.send('display:blank', type),
  unblankDisplay: (): void => ipcRenderer.send('display:unblank'),
  setDisplayState: (state: string): void => ipcRenderer.send('display:set-state', state),
  onDisplayState: (callback: (state: string) => void): (() => void) => {
    const handler = (_event: Electron.IpcRendererEvent, state: string): void => callback(state)
    ipcRenderer.on('slide:display-state', handler)
    return () => ipcRenderer.removeListener('slide:display-state', handler)
  },
  onSlideUpdated: (callback: (slideData: SlideData) => void): (() => void) => {
    const handler = (_event: Electron.IpcRendererEvent, data: SlideData): void => callback(data)
    ipcRenderer.on('slide:updated', handler)
    return () => ipcRenderer.removeListener('slide:updated', handler)
  },
  onBlank: (callback: (type: 'black' | 'logo') => void): (() => void) => {
    const handler = (_event: Electron.IpcRendererEvent, type: 'black' | 'logo'): void => callback(type)
    ipcRenderer.on('slide:blank', handler)
    return () => ipcRenderer.removeListener('slide:blank', handler)
  },
  onUnblank: (callback: () => void): (() => void) => {
    const handler = (): void => callback()
    ipcRenderer.on('slide:unblank', handler)
    return () => ipcRenderer.removeListener('slide:unblank', handler)
  },

  // Songs
  getAllSongs: (): Promise<Song[]> => ipcRenderer.invoke('songs:getAll'),
  getSong: (id: string): Promise<Song | null> => ipcRenderer.invoke('songs:get', id),
  searchSongs: (query: string): Promise<Song[]> => ipcRenderer.invoke('songs:search', query),
  createSong: (song: Omit<Song, 'id' | 'createdAt' | 'updatedAt'>): Promise<Song> => ipcRenderer.invoke('songs:create', song),
  updateSong: (id: string, data: Partial<Song>): Promise<Song | null> => ipcRenderer.invoke('songs:update', id, data),
  deleteSong: (id: string): Promise<boolean> => ipcRenderer.invoke('songs:delete', id),

  // Services
  getAllServices: (): Promise<Service[]> => ipcRenderer.invoke('services:getAll'),
  getService: (id: string): Promise<Service | null> => ipcRenderer.invoke('services:get', id),
  createService: (service: Omit<Service, 'id' | 'createdAt' | 'updatedAt'>): Promise<Service> => ipcRenderer.invoke('services:create', service),
  updateService: (id: string, data: Partial<Service>): Promise<Service | null> => ipcRenderer.invoke('services:update', id, data),
  deleteService: (id: string): Promise<boolean> => ipcRenderer.invoke('services:delete', id),

  // Settings
  getSettings: (): Promise<AppSettings> => ipcRenderer.invoke('settings:get'),
  updateSettings: (partial: Partial<AppSettings>): Promise<AppSettings> => ipcRenderer.invoke('settings:update', partial),

  // Auth
  login: (): Promise<unknown> => ipcRenderer.invoke('auth:login'),
  logout: (): Promise<boolean> => ipcRenderer.invoke('auth:logout'),
  getSession: (): Promise<unknown> => ipcRenderer.invoke('auth:getSession'),

  // Cloud Sync
  cloudUploadSong: (songId: string): Promise<boolean> => ipcRenderer.invoke('cloud:uploadSong', songId),
  cloudSearchSongs: (query: string): Promise<Song[]> => ipcRenderer.invoke('cloud:searchSongs', query),
  cloudDownloadSong: (songId: string): Promise<Song | null> => ipcRenderer.invoke('cloud:downloadSong', songId),
  cloudUploadAll: (): Promise<{ uploaded: number; failed: number }> => ipcRenderer.invoke('cloud:uploadAll'),

  // Audio playback (bidirectional)
  sendAudioCommand: (command: AudioCommand): void => ipcRenderer.send('audio:command', command),
  onAudioCommand: (callback: (command: AudioCommand) => void): (() => void) => {
    const handler = (_event: Electron.IpcRendererEvent, command: AudioCommand): void => callback(command)
    ipcRenderer.on('audio:onCommand', handler)
    return () => ipcRenderer.removeListener('audio:onCommand', handler)
  },
  sendAudioState: (state: AudioPlaybackState): void => ipcRenderer.send('audio:stateUpdate', state),
  onAudioState: (callback: (state: AudioPlaybackState) => void): (() => void) => {
    const handler = (_event: Electron.IpcRendererEvent, state: AudioPlaybackState): void => callback(state)
    ipcRenderer.on('audio:onState', handler)
    return () => ipcRenderer.removeListener('audio:onState', handler)
  },

  // Audio file management
  importAudioFile: (sourcePath: string): Promise<string> => ipcRenderer.invoke('audio:importFile', sourcePath),
  importTimingFile: (sourcePath: string): Promise<TimingEntry[]> => ipcRenderer.invoke('audio:importTiming', sourcePath),
  showOpenAudioDialog: (): Promise<string | null> => ipcRenderer.invoke('audio:showOpenDialog'),
  showOpenTimingDialog: (): Promise<string | null> => ipcRenderer.invoke('audio:showTimingDialog'),

  // Video playback (bidirectional)
  sendVideoCommand: (command: VideoCommand): void => ipcRenderer.send('video:command', command),
  onVideoCommand: (callback: (command: VideoCommand) => void): (() => void) => {
    const handler = (_event: Electron.IpcRendererEvent, command: VideoCommand): void => callback(command)
    ipcRenderer.on('video:onCommand', handler)
    return () => ipcRenderer.removeListener('video:onCommand', handler)
  },
  sendVideoState: (state: VideoPlaybackState): void => ipcRenderer.send('video:stateUpdate', state),
  onVideoState: (callback: (state: VideoPlaybackState) => void): (() => void) => {
    const handler = (_event: Electron.IpcRendererEvent, state: VideoPlaybackState): void => callback(state)
    ipcRenderer.on('video:onState', handler)
    return () => ipcRenderer.removeListener('video:onState', handler)
  },

  // Video file management
  importVideoFile: (sourcePath: string): Promise<VideoMeta> => ipcRenderer.invoke('video:importFile', sourcePath),
  getAllVideos: (): Promise<VideoMeta[]> => ipcRenderer.invoke('video:getAll'),
  deleteVideo: (id: string): Promise<boolean> => ipcRenderer.invoke('video:delete', id),
  showOpenVideoDialog: (): Promise<string | null> => ipcRenderer.invoke('video:showOpenDialog'),

  // Google Drive
  downloadDriveVideo: (urlOrId: string): Promise<VideoMeta> => ipcRenderer.invoke('drive:downloadVideo', urlOrId),
  onDriveDownloadProgress: (callback: (progress: { downloaded: number; total: number }) => void): (() => void) => {
    const handler = (_event: Electron.IpcRendererEvent, progress: { downloaded: number; total: number }): void => callback(progress)
    ipcRenderer.on('drive:downloadProgress', handler)
    return () => ipcRenderer.removeListener('drive:downloadProgress', handler)
  },

  // Bible
  getAllBibles: (): Promise<BibleMeta[]> => ipcRenderer.invoke('bible:getAll'),
  getBible: (id: string): Promise<BibleMeta | null> => ipcRenderer.invoke('bible:get', id),
  deleteBible: (id: string): Promise<boolean> => ipcRenderer.invoke('bible:delete', id),
  getBibleBooks: (bibleId: string): Promise<BibleBook[]> => ipcRenderer.invoke('bible:getBooks', bibleId),
  getBibleChapters: (bibleId: string, bookId: number): Promise<number> => ipcRenderer.invoke('bible:getChapters', bibleId, bookId),
  getBibleVerses: (bibleId: string, bookId: number, chapter: number, verseStart?: number, verseEnd?: number): Promise<BibleVerse[]> =>
    ipcRenderer.invoke('bible:getVerses', bibleId, bookId, chapter, verseStart, verseEnd),
  searchBibleText: (bibleId: string, query: string): Promise<BibleVerse[]> => ipcRenderer.invoke('bible:searchText', bibleId, query),
  searchBibleReference: (text: string, bibleId: string): Promise<ScriptureReference[]> => ipcRenderer.invoke('bible:searchReference', text, bibleId),
  importBibleCSV: (booksFile: string, versesFile: string, name: string, language: string): Promise<BibleMeta> =>
    ipcRenderer.invoke('bible:importCSV', booksFile, versesFile, name, language),
  importBibleZefania: (xmlFile: string): Promise<BibleMeta> => ipcRenderer.invoke('bible:importZefania', xmlFile),
  showBibleImportDialog: (type: 'csv-books' | 'csv-verses' | 'zefania'): Promise<string | null> =>
    ipcRenderer.invoke('bible:showImportDialog', type),

  // Themes
  getAllThemes: (): Promise<Theme[]> => ipcRenderer.invoke('themes:getAll'),
  getTheme: (id: string): Promise<Theme | null> => ipcRenderer.invoke('themes:get', id),
  createTheme: (theme: Omit<Theme, 'id' | 'createdAt' | 'updatedAt'>): Promise<Theme> => ipcRenderer.invoke('themes:create', theme),
  updateTheme: (id: string, data: Partial<Theme>): Promise<Theme | null> => ipcRenderer.invoke('themes:update', id, data),
  deleteTheme: (id: string): Promise<boolean> => ipcRenderer.invoke('themes:delete', id),
  duplicateTheme: (id: string, newName: string): Promise<Theme | null> => ipcRenderer.invoke('themes:duplicate', id, newName),
  exportTheme: (id: string): Promise<string | null> => ipcRenderer.invoke('themes:export', id),
  importTheme: (): Promise<Theme | null> => ipcRenderer.invoke('themes:import'),
  showThemeImageDialog: (): Promise<string | null> => ipcRenderer.invoke('themes:showImageDialog'),
  copyThemeBackground: (sourcePath: string, themeId: string): Promise<string> => ipcRenderer.invoke('themes:copyBackground', sourcePath, themeId),

  // Presentations
  importPresentationImages: (filePaths: string[], name: string): Promise<PresentationMeta> => ipcRenderer.invoke('presentation:importImages', filePaths, name),
  savePresentationPdfPages: (pages: ArrayBuffer[], name: string, originalPath: string): Promise<PresentationMeta> => ipcRenderer.invoke('presentation:savePdfPages', pages, name, originalPath),
  getAllPresentations: (): Promise<PresentationMeta[]> => ipcRenderer.invoke('presentation:getAll'),
  getPresentation: (id: string): Promise<PresentationMeta | null> => ipcRenderer.invoke('presentation:get', id),
  deletePresentation: (id: string): Promise<boolean> => ipcRenderer.invoke('presentation:delete', id),
  showPresentationImageDialog: (): Promise<string[] | null> => ipcRenderer.invoke('presentation:showImageDialog'),
  showPresentationPdfDialog: (): Promise<string | null> => ipcRenderer.invoke('presentation:showPdfDialog'),
  readPdfFile: (filePath: string): Promise<Buffer> => ipcRenderer.invoke('presentation:readPdf', filePath)
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore: allow fallback assignment when contextIsolation is disabled
  window.electron = electronAPI
  // @ts-ignore: allow fallback assignment when contextIsolation is disabled
  window.api = api
}
