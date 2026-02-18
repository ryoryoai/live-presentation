import { app, shell, BrowserWindow, screen, ipcMain, dialog } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import {
  getAllSongs, getSong, createSong, updateSong, deleteSong, searchSongs,
  getAllServices, getService, createService, updateService, deleteService,
  getSettings, updateSettings, closeDb
} from './database'
import { loginWithGoogle, logout, restoreSession } from './supabase'
import { uploadSong, searchSharedSongs, downloadSong, uploadAllSongs } from './cloud-sync'
import { importVideoFile, getAllVideos, deleteVideo, ensureVideoDirs, importVideoFromDownload } from './video-manager'
import { downloadFromGoogleDrive } from './google-drive'
import { getAllBibles, getBible, deleteBible, getBooks, getChapterCount, getVerses, searchText, parseReference } from './bible-manager'
import { importCSV, importZefania } from './bible-import'
import { getAllThemes, getTheme, createTheme, updateTheme, deleteTheme, duplicateTheme, exportTheme, importTheme, copyBackgroundFile, ensureThemeDirs } from './theme-manager'
import { importImages, savePdfPages, getAllPresentations, getPresentation, deletePresentation, readPdfFile, ensurePresentationDirs } from './presentation-manager'
import { importAudioFile, importTimingFile, ensureAudioDirs } from './audio-manager'

let mainWindow: BrowserWindow | null = null
let displayWindow: BrowserWindow | null = null

function normalizeHttpUrl(raw: unknown): string {
  if (typeof raw !== 'string') throw new Error('URL must be a string')
  let parsed: URL
  try {
    parsed = new URL(raw)
  } catch {
    throw new Error('Invalid URL')
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http(s) URLs are allowed')
  }
  return parsed.toString()
}

function createMainWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    show: false,
    autoHideMenuBar: true,
    title: 'Live Presentation',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow!.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
    if (displayWindow) {
      displayWindow.close()
      displayWindow = null
    }
  })
}

function createDisplayWindow(displayId?: number): void {
  const displays = screen.getAllDisplays()
  const primaryDisplay = screen.getPrimaryDisplay()

  let targetDisplay = displays.find((d) => d.id === displayId)
  if (!targetDisplay) {
    targetDisplay = displays.find((d) => d.id !== primaryDisplay.id) || primaryDisplay
  }

  const { x, y, width, height } = targetDisplay.bounds

  displayWindow = new BrowserWindow({
    x,
    y,
    width,
    height,
    fullscreen: true,
    frame: false,
    autoHideMenuBar: true,
    skipTaskbar: true,
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  displayWindow.on('ready-to-show', () => {
    displayWindow!.show()
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    displayWindow.loadURL(process.env['ELECTRON_RENDERER_URL'] + '/display.html')
  } else {
    displayWindow.loadFile(join(__dirname, '../renderer/display.html'))
  }

  displayWindow.on('closed', () => {
    displayWindow = null
  })
}

// ---- IPC: Shell ----

ipcMain.handle('shell:openExternal', async (_event, rawUrl: unknown) => {
  const url = normalizeHttpUrl(rawUrl)
  await shell.openExternal(url)
  return true
})

// ---- IPC: Display ----

ipcMain.handle('displays:getAll', () => {
  const displays = screen.getAllDisplays()
  const primary = screen.getPrimaryDisplay()
  return displays.map((d) => ({
    id: d.id,
    label: d.label || `Display ${d.id}`,
    width: d.bounds.width,
    height: d.bounds.height,
    isPrimary: d.id === primary.id
  }))
})

ipcMain.handle('display:open', (_event, displayId?: number) => {
  if (displayWindow) displayWindow.close()
  createDisplayWindow(displayId)
  return true
})

ipcMain.handle('display:close', () => {
  if (displayWindow) {
    displayWindow.close()
    displayWindow = null
  }
  return true
})

ipcMain.on('display:update-slide', (_event, slideData) => {
  if (displayWindow && !displayWindow.isDestroyed()) {
    displayWindow.webContents.send('slide:updated', slideData)
  }
})

ipcMain.on('display:blank', (_event, blankType: 'black' | 'logo') => {
  if (displayWindow && !displayWindow.isDestroyed()) {
    displayWindow.webContents.send('slide:blank', blankType)
  }
})

ipcMain.on('display:unblank', () => {
  if (displayWindow && !displayWindow.isDestroyed()) {
    displayWindow.webContents.send('slide:unblank')
  }
})

ipcMain.on('display:set-state', (_event, state: string) => {
  if (displayWindow && !displayWindow.isDestroyed()) {
    displayWindow.webContents.send('slide:display-state', state)
    // Desktop mode: hide the display window
    if (state === 'desktop') {
      displayWindow.setOpacity(0)
    } else {
      displayWindow.setOpacity(1)
    }
  }
})

// ---- IPC: Songs ----

ipcMain.handle('songs:getAll', () => getAllSongs())
ipcMain.handle('songs:get', (_e, id: string) => getSong(id))
ipcMain.handle('songs:search', (_e, query: string) => searchSongs(query))
ipcMain.handle('songs:create', (_e, song) => createSong(song))
ipcMain.handle('songs:update', (_e, id: string, data) => updateSong(id, data))
ipcMain.handle('songs:delete', (_e, id: string) => deleteSong(id))

// ---- IPC: Services ----

ipcMain.handle('services:getAll', () => getAllServices())
ipcMain.handle('services:get', (_e, id: string) => getService(id))
ipcMain.handle('services:create', (_e, service) => createService(service))
ipcMain.handle('services:update', (_e, id: string, data) => updateService(id, data))
ipcMain.handle('services:delete', (_e, id: string) => deleteService(id))

// ---- IPC: Settings ----

ipcMain.handle('settings:get', () => getSettings())
ipcMain.handle('settings:update', (_e, partial) => updateSettings(partial))

// ---- IPC: Auth ----

ipcMain.handle('auth:login', async () => {
  const session = await loginWithGoogle()
  return session ? { user: session.user, access_token: session.access_token } : null
})

ipcMain.handle('auth:logout', async () => {
  await logout()
  return true
})

ipcMain.handle('auth:getSession', async () => {
  const session = await restoreSession()
  return session ? { user: session.user, access_token: session.access_token } : null
})

// ---- IPC: Cloud Sync ----

ipcMain.handle('cloud:uploadSong', async (_e, songId: string) => uploadSong(songId))
ipcMain.handle('cloud:searchSongs', async (_e, query: string) => searchSharedSongs(query))
ipcMain.handle('cloud:downloadSong', async (_e, songId: string) => downloadSong(songId))
ipcMain.handle('cloud:uploadAll', async () => uploadAllSongs())

// ---- IPC: Audio Playback (bidirectional) ----

// Operator → Display: send audio command
ipcMain.on('audio:command', (_event, command) => {
  if (displayWindow && !displayWindow.isDestroyed()) {
    displayWindow.webContents.send('audio:onCommand', command)
  }
})

// Display → Operator: send audio state update
ipcMain.on('audio:stateUpdate', (_event, state) => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('audio:onState', state)
  }
})

// ---- IPC: Audio File Management ----

ipcMain.handle('audio:importFile', (_e, sourcePath: string) => {
  return importAudioFile(sourcePath)
})

ipcMain.handle('audio:importTiming', (_e, sourcePath: string) => {
  return importTimingFile(sourcePath)
})

ipcMain.handle('audio:showOpenDialog', async () => {
  if (!mainWindow) return null
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Select Audio File',
    filters: [
      { name: 'Audio Files', extensions: ['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac', 'wma'] }
    ],
    properties: ['openFile']
  })
  if (result.canceled || result.filePaths.length === 0) return null
  return result.filePaths[0]
})

ipcMain.handle('audio:showTimingDialog', async () => {
  if (!mainWindow) return null
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Select Timing JSON File',
    filters: [
      { name: 'JSON Files', extensions: ['json'] }
    ],
    properties: ['openFile']
  })
  if (result.canceled || result.filePaths.length === 0) return null
  return result.filePaths[0]
})

// ---- IPC: Video Playback (bidirectional) ----

// Operator → Display: send video command
ipcMain.on('video:command', (_event, command) => {
  if (displayWindow && !displayWindow.isDestroyed()) {
    displayWindow.webContents.send('video:onCommand', command)
  }
})

// Display → Operator: send video state update
ipcMain.on('video:stateUpdate', (_event, state) => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('video:onState', state)
  }
})

// ---- IPC: Video File Management ----

ipcMain.handle('video:importFile', (_e, sourcePath: string) => {
  return importVideoFile(sourcePath)
})

ipcMain.handle('video:getAll', () => {
  return getAllVideos()
})

ipcMain.handle('video:delete', (_e, id: string) => {
  return deleteVideo(id)
})

ipcMain.handle('video:showOpenDialog', async () => {
  if (!mainWindow) return null
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Select Video File',
    filters: [
      { name: 'Video Files', extensions: ['mp4', 'webm', 'mov', 'avi', 'mkv', 'm4v', 'ogv'] }
    ],
    properties: ['openFile']
  })
  if (result.canceled || result.filePaths.length === 0) return null
  return result.filePaths[0]
})

// ---- IPC: Google Drive Download ----

ipcMain.handle('drive:downloadVideo', async (_event, urlOrId: string) => {
  const result = await downloadFromGoogleDrive(urlOrId, (downloaded, total) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('drive:downloadProgress', { downloaded, total })
    }
  })
  return importVideoFromDownload(result.filePath, result.fileName, 'google-drive')
})

// ---- IPC: Bible ----

ipcMain.handle('bible:getAll', () => getAllBibles())
ipcMain.handle('bible:get', (_e, id: string) => getBible(id))
ipcMain.handle('bible:delete', (_e, id: string) => deleteBible(id))
ipcMain.handle('bible:getBooks', (_e, bibleId: string) => getBooks(bibleId))
ipcMain.handle('bible:getChapters', (_e, bibleId: string, bookId: number) => getChapterCount(bibleId, bookId))
ipcMain.handle('bible:getVerses', (_e, bibleId: string, bookId: number, chapter: number, verseStart?: number, verseEnd?: number) =>
  getVerses(bibleId, bookId, chapter, verseStart, verseEnd)
)
ipcMain.handle('bible:searchText', (_e, bibleId: string, query: string) => searchText(bibleId, query))
ipcMain.handle('bible:searchReference', (_e, text: string, bibleId: string) => parseReference(text, bibleId))

ipcMain.handle('bible:importCSV', async (_e, booksFile: string, versesFile: string, name: string, language: string) =>
  importCSV(booksFile, versesFile, name, language)
)
ipcMain.handle('bible:importZefania', async (_e, xmlFile: string) => importZefania(xmlFile))

ipcMain.handle('bible:showImportDialog', async (_e, type: 'csv-books' | 'csv-verses' | 'zefania') => {
  if (!mainWindow) return null
  const filters = type === 'zefania'
    ? [{ name: 'Zefania XML', extensions: ['xml'] }]
    : [{ name: 'CSV Files', extensions: ['csv', 'txt'] }]
  const result = await dialog.showOpenDialog(mainWindow, {
    title: type === 'zefania' ? 'Select Zefania XML File' : 'Select CSV File',
    filters,
    properties: ['openFile']
  })
  if (result.canceled || result.filePaths.length === 0) return null
  return result.filePaths[0]
})

// ---- IPC: Themes ----

ipcMain.handle('themes:getAll', () => getAllThemes())
ipcMain.handle('themes:get', (_e, id: string) => getTheme(id))
ipcMain.handle('themes:create', (_e, theme) => createTheme(theme))
ipcMain.handle('themes:update', (_e, id: string, data) => updateTheme(id, data))
ipcMain.handle('themes:delete', (_e, id: string) => deleteTheme(id))
ipcMain.handle('themes:duplicate', (_e, id: string, newName: string) => duplicateTheme(id, newName))
ipcMain.handle('themes:export', (_e, id: string) => exportTheme(id))
ipcMain.handle('themes:import', async () => {
  if (!mainWindow) return null
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Import Theme',
    filters: [{ name: 'Theme JSON', extensions: ['json'] }],
    properties: ['openFile']
  })
  if (result.canceled || result.filePaths.length === 0) return null
  return importTheme(result.filePaths[0])
})
ipcMain.handle('themes:showImageDialog', async () => {
  if (!mainWindow) return null
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Select Background Image',
    filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'] }],
    properties: ['openFile']
  })
  if (result.canceled || result.filePaths.length === 0) return null
  return result.filePaths[0]
})
ipcMain.handle('themes:copyBackground', (_e, sourcePath: string, themeId: string) =>
  copyBackgroundFile(sourcePath, themeId)
)

// ---- IPC: Presentations ----

ipcMain.handle('presentation:importImages', (_e, filePaths: string[], name: string) => {
  return importImages(filePaths, name)
})

ipcMain.handle('presentation:savePdfPages', (_e, pages: ArrayBuffer[], name: string, originalPath: string) => {
  const buffers = pages.map(ab => Buffer.from(ab))
  return savePdfPages(buffers, name, originalPath)
})

ipcMain.handle('presentation:getAll', () => getAllPresentations())
ipcMain.handle('presentation:get', (_e, id: string) => getPresentation(id))
ipcMain.handle('presentation:delete', (_e, id: string) => deletePresentation(id))

ipcMain.handle('presentation:showImageDialog', async () => {
  if (!mainWindow) return null
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Select Image Files',
    filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp'] }],
    properties: ['openFile', 'multiSelections']
  })
  if (result.canceled || result.filePaths.length === 0) return null
  return result.filePaths
})

ipcMain.handle('presentation:showPdfDialog', async () => {
  if (!mainWindow) return null
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Select PDF File',
    filters: [{ name: 'PDF Files', extensions: ['pdf'] }],
    properties: ['openFile']
  })
  if (result.canceled || result.filePaths.length === 0) return null
  return result.filePaths[0]
})

ipcMain.handle('presentation:readPdf', (_e, filePath: string) => {
  return readPdfFile(filePath)
})

// ---- App Lifecycle ----

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.live-presentation')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  ensureVideoDirs()
  ensureAudioDirs()
  ensureThemeDirs()
  ensurePresentationDirs()
  createMainWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', () => {
  closeDb()
})
