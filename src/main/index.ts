import { app, BrowserWindow } from 'electron'
import { handlers } from './ipc/handlers'
import { registerIpc } from './ipc/register'
import { createMainWindow } from './window'

void app.whenReady().then(() => {
  registerIpc(handlers)
  createMainWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
