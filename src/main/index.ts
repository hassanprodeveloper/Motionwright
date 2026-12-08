import { app, BrowserWindow } from 'electron'
import { createRealClaudeService } from './claude/wire'
import { createHandlers } from './ipc/handlers'
import { registerIpc } from './ipc/register'
import { createSettingsStore } from './settings/store'
import { createMainWindow } from './window'

void app.whenReady().then(async () => {
  const store = createSettingsStore(app.getPath('userData'))
  await store.load()
  const claude = createRealClaudeService(store)
  registerIpc(createHandlers({ claude, store }))
  createMainWindow()
  void claude.recheck() // health check at every launch (ADR 0004)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
