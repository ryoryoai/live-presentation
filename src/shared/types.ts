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
  videoPath?: string
  videoThumbnailPath?: string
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
  videoPath?: string
  videoAutoPlay?: boolean
  videoLoop?: boolean
  videoVolume?: number
  audioPath?: string
  audioAutoPlay?: boolean
  audioVolume?: number
  footer?: string
  themeId?: string
  themeBackground?: ThemeBackground
  themeFontMain?: ThemeFont
  themeFontFooter?: ThemeFont
  themeAlignMain?: ThemeAlignment
  themeAlignFooter?: ThemeAlignment
  themePositionMain?: ThemePosition
  themePositionFooter?: ThemePosition
  verseLabel?: string  // e.g. "V1", "C", "B1" — for verse shortcut navigation
}

export type TransitionType = 'fade' | 'slide-left' | 'slide-right' | 'slide-up' | 'none'

// ---- Display State ----

export type DisplayState = 'show' | 'blank' | 'theme' | 'desktop'
export type SlideLimits = 'end' | 'wrap' | 'next'

// ---- Service (Worship Order) ----

export type ServiceItemType = 'song' | 'scripture' | 'media' | 'custom' | 'presentation'

export interface ServiceItemBase {
  id: string
  type: ServiceItemType
  title: string
}

export interface SongServiceItem extends ServiceItemBase {
  type: 'song'
  songId: string
  selectedVerses: string[] // labels like ["V1", "C", "V2", "C"]
  audioPath?: string
  timingData?: TimingEntry[]
}

export interface ScriptureServiceItem extends ServiceItemBase {
  type: 'scripture'
  reference: string
  text: string
  scriptureRefs?: ScriptureReference[]
  layout?: 'per-verse' | 'continuous'
}

export interface MediaServiceItem extends ServiceItemBase {
  type: 'media'
  filePath: string
  mediaType: 'image' | 'video'
  thumbnailPath?: string
  duration?: number
  loop?: boolean
}

export interface CustomServiceItem extends ServiceItemBase {
  type: 'custom'
  slides: SlideData[]
}

export interface PresentationServiceItem extends ServiceItemBase {
  type: 'presentation'
  presentationId: string
  pageCount: number
  pages: string[]
}

export type ServiceItem = SongServiceItem | ScriptureServiceItem | MediaServiceItem | CustomServiceItem | PresentationServiceItem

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
  globalThemeId: string
}

export const DEFAULT_SETTINGS: AppSettings = {
  defaultFontSize: 64,
  defaultFontFamily: "'Noto Sans JP', 'Hiragino Sans', sans-serif",
  defaultTextColor: '#ffffff',
  defaultBackground: '#1a1a2e',
  defaultTransition: 'fade',
  defaultTransitionDuration: 500,
  globalThemeId: ''
}

// ---- Audio ----

export interface TimingEntry {
  start: number
  end: number
  text: string
}

export interface AudioPlaybackState {
  currentTime: number
  duration: number
  isPlaying: boolean
  isLoaded: boolean
  volume: number
  error: string | null
}

export interface AudioCommand {
  action: 'play' | 'pause' | 'seek' | 'setVolume' | 'stop'
  value?: number
}

// ---- Video ----

export interface VideoPlaybackState {
  currentTime: number
  duration: number
  isPlaying: boolean
  isLoaded: boolean
  volume: number
  isLooping: boolean
  error: string | null
}

export interface VideoCommand {
  action: 'play' | 'pause' | 'seek' | 'setVolume' | 'setLoop' | 'stop'
  value?: number
  flag?: boolean
}

export interface VideoMeta {
  id: string
  fileName: string
  filePath: string
  originalName: string
  fileSize: number
  duration: number
  width: number
  height: number
  thumbnailPath: string
  mimeType: string
  sourceType: 'local' | 'google-drive'
  googleDriveFileId?: string
  createdAt: string
}

// ---- Presentation ----

export interface PresentationMeta {
  id: string
  name: string
  sourceType: 'images' | 'pdf'
  pageCount: number
  pagePaths: string[]
  originalPath: string
  createdAt: string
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

// ---- Bible ----

export interface BibleMeta {
  id: string
  name: string
  language: string
  copyright: string
  createdAt: string
}

export interface BibleBook {
  id: number
  bibleId: string
  name: string
  abbreviation: string
  testament: 'OT' | 'NT'
  chapterCount: number
}

export interface BibleVerse {
  id: number
  bookId: number
  chapter: number
  verse: number
  text: string
}

export interface ScriptureReference {
  bibleId: string
  bibleName: string
  bookName: string
  bookId: number
  chapter: number
  verseStart: number
  verseEnd: number
  text: string
}

// ---- Theme ----

export type BackgroundType = 'solid' | 'gradient' | 'image' | 'video' | 'transparent'
export type GradientDirection = 'horizontal' | 'vertical' | 'circular' | 'diagonal-left' | 'diagonal-right'
export type HorizontalAlign = 'left' | 'center' | 'right' | 'justify'
export type VerticalAlign = 'top' | 'middle' | 'bottom'
export type ThemeLevel = 'global' | 'service' | 'song'

export interface ThemeBackground {
  type: BackgroundType
  color: string
  gradientStart: string
  gradientEnd: string
  gradientDirection: GradientDirection
  imagePath: string
  videoPath: string
  borderColor: string
}

export interface ThemeFont {
  name: string
  size: number
  color: string
  bold: boolean
  italic: boolean
  outline: boolean
  outlineColor: string
  outlineSize: number
  shadow: boolean
  shadowColor: string
  shadowSize: number
  lineSpacing: number
  letterSpacing: number
}

export interface ThemePosition {
  x: number
  y: number
  width: number
  height: number
  useDefault: boolean
}

export interface ThemeAlignment {
  horizontal: HorizontalAlign
  vertical: VerticalAlign
}

export interface Theme {
  id: string
  name: string
  background: ThemeBackground
  fontMain: ThemeFont
  fontFooter: ThemeFont
  positionMain: ThemePosition
  positionFooter: ThemePosition
  alignMain: ThemeAlignment
  alignFooter: ThemeAlignment
  transition: TransitionType
  transitionDuration: number
  createdAt: string
  updatedAt: string
}

export const DEFAULT_THEME_BACKGROUND: ThemeBackground = {
  type: 'solid',
  color: '#1a1a2e',
  gradientStart: '#1a1a2e',
  gradientEnd: '#16213e',
  gradientDirection: 'vertical',
  imagePath: '',
  videoPath: '',
  borderColor: 'transparent'
}

export const DEFAULT_THEME_FONT: ThemeFont = {
  name: "'Noto Sans JP', sans-serif",
  size: 64,
  color: '#ffffff',
  bold: true,
  italic: false,
  outline: false,
  outlineColor: '#000000',
  outlineSize: 2,
  shadow: true,
  shadowColor: 'rgba(0,0,0,0.5)',
  shadowSize: 3,
  lineSpacing: 0,
  letterSpacing: 0
}

export const DEFAULT_THEME_FONT_FOOTER: ThemeFont = {
  name: "'Noto Sans JP', sans-serif",
  size: 24,
  color: '#cccccc',
  bold: false,
  italic: false,
  outline: false,
  outlineColor: '#000000',
  outlineSize: 0,
  shadow: false,
  shadowColor: 'rgba(0,0,0,0.5)',
  shadowSize: 0,
  lineSpacing: 0,
  letterSpacing: 0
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
  DISPLAY_SET_STATE: 'display:set-state',
  SLIDE_UPDATED: 'slide:updated',
  SLIDE_BLANK: 'slide:blank',
  SLIDE_UNBLANK: 'slide:unblank',
  SLIDE_DISPLAY_STATE: 'slide:display-state',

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
  AUTH_ON_STATE_CHANGE: 'auth:onStateChange',

  // Video playback (bidirectional IPC)
  VIDEO_COMMAND: 'video:command',
  VIDEO_STATE_UPDATE: 'video:stateUpdate',
  VIDEO_ON_COMMAND: 'video:onCommand',
  VIDEO_ON_STATE: 'video:onState',

  // Audio playback (bidirectional IPC)
  AUDIO_COMMAND: 'audio:command',
  AUDIO_STATE_UPDATE: 'audio:stateUpdate',
  AUDIO_ON_COMMAND: 'audio:onCommand',
  AUDIO_ON_STATE: 'audio:onState',

  // Audio file management
  AUDIO_IMPORT_FILE: 'audio:importFile',
  AUDIO_IMPORT_TIMING: 'audio:importTiming',
  AUDIO_SHOW_OPEN_DIALOG: 'audio:showOpenDialog',
  AUDIO_SHOW_TIMING_DIALOG: 'audio:showTimingDialog',

  // Video file management
  VIDEO_IMPORT_FILE: 'video:importFile',
  VIDEO_GET_ALL: 'video:getAll',
  VIDEO_DELETE: 'video:delete',
  VIDEO_SHOW_OPEN_DIALOG: 'video:showOpenDialog',

  // Google Drive
  DRIVE_DOWNLOAD_VIDEO: 'drive:downloadVideo',
  DRIVE_DOWNLOAD_PROGRESS: 'drive:downloadProgress',

  // Bible
  BIBLE_GET_ALL: 'bible:getAll',
  BIBLE_GET: 'bible:get',
  BIBLE_DELETE: 'bible:delete',
  BIBLE_IMPORT_CSV: 'bible:importCSV',
  BIBLE_IMPORT_ZEFANIA: 'bible:importZefania',
  BIBLE_GET_BOOKS: 'bible:getBooks',
  BIBLE_GET_CHAPTERS: 'bible:getChapters',
  BIBLE_GET_VERSES: 'bible:getVerses',
  BIBLE_SEARCH_TEXT: 'bible:searchText',
  BIBLE_SEARCH_REFERENCE: 'bible:searchReference',
  BIBLE_SHOW_IMPORT_DIALOG: 'bible:showImportDialog',

  // Themes
  THEMES_GET_ALL: 'themes:getAll',
  THEMES_GET: 'themes:get',
  THEMES_CREATE: 'themes:create',
  THEMES_UPDATE: 'themes:update',
  THEMES_DELETE: 'themes:delete',
  THEMES_DUPLICATE: 'themes:duplicate',
  THEMES_EXPORT: 'themes:export',
  THEMES_IMPORT: 'themes:import',
  THEMES_GET_FONTS: 'themes:getFonts',
  THEMES_SHOW_IMAGE_DIALOG: 'themes:showImageDialog',

  // Presentations
  PRESENTATION_IMPORT_IMAGES: 'presentation:importImages',
  PRESENTATION_SAVE_PDF_PAGES: 'presentation:savePdfPages',
  PRESENTATION_GET_ALL: 'presentation:getAll',
  PRESENTATION_GET: 'presentation:get',
  PRESENTATION_DELETE: 'presentation:delete',
  PRESENTATION_SHOW_IMAGE_DIALOG: 'presentation:showImageDialog',
  PRESENTATION_SHOW_PDF_DIALOG: 'presentation:showPdfDialog',
  PRESENTATION_READ_PDF: 'presentation:readPdf'
} as const
