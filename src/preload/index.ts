import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type { Song, Service, SlideData, DisplayInfo, AppSettings } from '../shared/types'

const api = {
  // Display management
  getDisplays: (): Promise<DisplayInfo[]> => ipcRenderer.invoke('displays:getAll'),
  openDisplay: (displayId?: number): Promise<boolean> => ipcRenderer.invoke('display:open', displayId),
  closeDisplay: (): Promise<boolean> => ipcRenderer.invoke('display:close'),
  updateSlide: (slideData: SlideData): void => ipcRenderer.send('display:update-slide', slideData),
  blankDisplay: (type: 'black' | 'logo'): void => ipcRenderer.send('display:blank', type),
  unblankDisplay: (): void => ipcRenderer.send('display:unblank'),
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
  login: (): Promise<any> => ipcRenderer.invoke('auth:login'),
  logout: (): Promise<boolean> => ipcRenderer.invoke('auth:logout'),
  getSession: (): Promise<any> => ipcRenderer.invoke('auth:getSession'),

  // Cloud Sync
  cloudUploadSong: (songId: string): Promise<boolean> => ipcRenderer.invoke('cloud:uploadSong', songId),
  cloudSearchSongs: (query: string): Promise<Song[]> => ipcRenderer.invoke('cloud:searchSongs', query),
  cloudDownloadSong: (songId: string): Promise<Song | null> => ipcRenderer.invoke('cloud:downloadSong', songId),
  cloudUploadAll: (): Promise<{ uploaded: number; failed: number }> => ipcRenderer.invoke('cloud:uploadAll')
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore
  window.electron = electronAPI
  // @ts-ignore
  window.api = api
}
