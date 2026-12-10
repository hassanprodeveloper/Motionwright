import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { BrowserWindow, shell } from 'electron'
import { isAppUrl, isExternalAllowed } from './window-guards'

// Window icon for Windows/Linux dev runs; packaged builds use build/icon.*.
const iconPath = join(import.meta.dirname, '../../resources/icon.png')

export function createMainWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    show: false,
    title: 'Motionwright',
    ...(existsSync(iconPath) ? { icon: iconPath } : {}),
    webPreferences: {
      preload: join(import.meta.dirname, '../preload/index.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  win.once('ready-to-show', () => win.show())
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isExternalAllowed(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })

  const devUrl = process.env['ELECTRON_RENDERER_URL']
  const indexHtml = join(import.meta.dirname, '../renderer/index.html')
  // The window never leaves the app (ADR 0025); links go through the open handler above.
  const keepInApp = (event: { url: string; preventDefault: () => void }): void => {
    if (!isAppUrl(event.url, devUrl, indexHtml)) event.preventDefault()
  }
  win.webContents.on('will-navigate', keepInApp)
  win.webContents.on('will-redirect', keepInApp)

  if (devUrl) void win.loadURL(devUrl)
  else void win.loadFile(indexHtml)

  return win
}
