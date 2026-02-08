// ---- Song / Lyrics ----

export interface SongVerse {
  type: 'verse' | 'chorus' | 'bridge' | 'intro' | 'outro' | 'other'
  label: string // e.g. "V1", "C", "B1"
  lines: string[] // each line of text
}

export interface Song {
  id: string
  title: string
  author: string
  copyright: string
  ccliNumber: string
  verses: SongVerse[]
  defaultBackground: string
  createdAt: string
  updatedAt: string
}

// ---- Slide ----

export interface SlideData {
  text: string
  fontSize?: number
  fontFamily?: string
  color?: string
  background?: string
  transition?: TransitionType
  transitionDuration?: number
}

export type TransitionType = 'fade' | 'slide-left' | 'slide-right' | 'slide-up' | 'none'

// ---- Service (Worship Order) ----

export type ServiceItemType = 'song' | 'scripture' | 'media' | 'custom'

export interface ServiceItemBase {
  id: string
  type: ServiceItemType
  title: string
}

export interface SongServiceItem extends ServiceItemBase {
  type: 'song'
  songId: string
  selectedVerses: string[] // labels like ["V1", "C", "V2", "C"]
}

export interface ScriptureServiceItem extends ServiceItemBase {
  type: 'scripture'
  reference: string
  text: string
}

export interface MediaServiceItem extends ServiceItemBase {
  type: 'media'
  filePath: string
  mediaType: 'image' | 'video'
}

export interface CustomServiceItem extends ServiceItemBase {
  type: 'custom'
  slides: SlideData[]
}

export type ServiceItem = SongServiceItem | ScriptureServiceItem | MediaServiceItem | CustomServiceItem

export interface Service {
  id: string
  name: string
  date: string
  items: ServiceItem[]
  createdAt: string
  updatedAt: string
}

// ---- Display ----

export interface DisplayInfo {
  id: number
  label: string
  width: number
  height: number
  isPrimary: boolean
}

// ---- Settings ----

export interface AppSettings {
  defaultFontSize: number
  defaultFontFamily: string
  defaultTextColor: string
  defaultBackground: string
  defaultTransition: TransitionType
  defaultTransitionDuration: number
}

export const DEFAULT_SETTINGS: AppSettings = {
  defaultFontSize: 64,
  defaultFontFamily: "'Noto Sans JP', 'Hiragino Sans', sans-serif",
  defaultTextColor: '#ffffff',
  defaultBackground: '#1a1a2e',
  defaultTransition: 'fade',
  defaultTransitionDuration: 500
}

// ---- Auth / Tenant ----

export interface Church {
  id: string
  name: string
  logoUrl: string | null
  createdAt: string
}

export interface UserProfile {
  id: string
  email: string
  displayName: string
  avatarUrl: string | null
  churchId: string | null
}

// ---- IPC Channel Names ----

export const IPC = {
  // Display management
  DISPLAYS_GET_ALL: 'displays:getAll',
  DISPLAY_OPEN: 'display:open',
  DISPLAY_CLOSE: 'display:close',
  DISPLAY_UPDATE_SLIDE: 'display:update-slide',
  DISPLAY_BLANK: 'display:blank',
  DISPLAY_UNBLANK: 'display:unblank',
  SLIDE_UPDATED: 'slide:updated',
  SLIDE_BLANK: 'slide:blank',
  SLIDE_UNBLANK: 'slide:unblank',

  // Database - Songs
  SONGS_GET_ALL: 'songs:getAll',
  SONGS_GET: 'songs:get',
  SONGS_CREATE: 'songs:create',
  SONGS_UPDATE: 'songs:update',
  SONGS_DELETE: 'songs:delete',
  SONGS_SEARCH: 'songs:search',

  // Database - Services
  SERVICES_GET_ALL: 'services:getAll',
  SERVICES_GET: 'services:get',
  SERVICES_CREATE: 'services:create',
  SERVICES_UPDATE: 'services:update',
  SERVICES_DELETE: 'services:delete',

  // Database - Settings
  SETTINGS_GET: 'settings:get',
  SETTINGS_UPDATE: 'settings:update',

  // Auth
  AUTH_LOGIN: 'auth:login',
  AUTH_LOGOUT: 'auth:logout',
  AUTH_GET_SESSION: 'auth:getSession',
  AUTH_ON_STATE_CHANGE: 'auth:onStateChange'
} as const
