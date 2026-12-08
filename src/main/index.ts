import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { app, BrowserWindow } from 'electron'
import { createRealChat } from './chat/wire'
import { createRealClaudeService, openTerminal } from './claude/wire'
import { createHandlers } from './ipc/handlers'
import { registerIpc } from './ipc/register'
import { createRealModules } from './modules/wire'
import { createFakeRenderer } from './render/fake'
import { createSettingsStore } from './settings/store'
import { createMainWindow } from './window'

app.setName('Motionwright')

void app.whenReady().then(async () => {
  const dockIcon = join(import.meta.dirname, '../../resources/icon.png')
  if (process.platform === 'darwin' && existsSync(dockIcon)) app.dock?.setIcon(dockIcon)
  const store = createSettingsStore(app.getPath('userData'))
  await store.load()
  const claude = createRealClaudeService(store)
  const { modules, machine } = createRealModules()
  const { generations, chat } = await createRealChat(claude, createFakeRenderer()) // replaced by the Hyperframes adapter in the next commit
  registerIpc(createHandlers({ claude, store, modules, machine, openTerminal, generations, chat }))
  createMainWindow()
  void modules.recheckAll()
  void claude.recheck() // health check at every launch (ADR 0004)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
