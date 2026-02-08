import { app, shell, BrowserWindow, screen, ipcMain } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import {
  getAllSongs, getSong, createSong, updateSong, deleteSong, searchSongs,
  getAllServices, getService, createService, updateService, deleteService,
  getSettings, updateSettings, closeDb
} from './database'
import { loginWithGoogle, logout, restoreSession } from './supabase'
import { uploadSong, searchSharedSongs, downloadSong, uploadAllSongs } from './cloud-sync'

let mainWindow: BrowserWindow | null = null
let displayWindow: BrowserWindow | null = null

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

// ---- App Lifecycle ----

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.live-presentation')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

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
