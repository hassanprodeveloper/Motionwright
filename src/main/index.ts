import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { app, BrowserWindow, ipcMain, shell } from 'electron'
import { harnessContract } from '@shared/ipc/harness/contract'
import { createAppSettings, settingsBackend } from './boot/app-settings'
import { wipeLegacyData } from './boot/legacy-wipe'
import { createRealClaudeService, openTerminal } from './claude/wire'
import { installErrorLog } from './diagnostics/error-log'
import { createRealDiagnostics } from './diagnostics/wire'
import { createKeptHandlers } from './ipc/handlers'
import { appHandlers } from './ipc/harness/handlers/app'
import { registerHarnessIpc } from './ipc/harness/register'
import { registerKeptIpc } from './ipc/register'
import { registerMediaProtocol, registerMediaScheme } from './media/protocol'
import { createRealModules } from './modules/wire'
import { createSettingsStore } from './settings/store'
import { createMainWindow } from './window'
import { isAppUrl } from './window-guards'

const errorLog = installErrorLog() // recent main-process errors for "Copy diagnostics"
app.setName('Motionwright')
registerMediaScheme() // must run before the app is ready (ADR 0016)

/**
 * Phase 0 boot (BUILD-PLAN): kept services plus the harness IPC. Harness channels without a built
 * handler reject with "Not built yet"; phase 2 wires the real services and the full boot order.
 */
void app.whenReady().then(async () => {
  const dockIcon = join(import.meta.dirname, '../../resources/icon.png')
  if (process.platform === 'darwin' && existsSync(dockIcon)) app.dock?.setIcon(dockIcon)
  registerMediaProtocol()
  const store = createSettingsStore(app.getPath('userData'))
  await store.load()
  const dataDir = join(app.getPath('userData'), 'data')
  // Boot order step 1 (review round 2): the wipe runs before anything reads the data folder.
  await wipeLegacyData(dataDir).catch((e: unknown) => errorLog.add(`legacy wipe failed: ${e}`))
  const claude = createRealClaudeService(store)
  const { modules, machine, voices } = createRealModules()
  const appSettings = createAppSettings(settingsBackend(store))
  await appSettings.load()
  // Only the app's own page may call IPC (security review L5).
  const trusted = (url: string): boolean =>
    isAppUrl(
      url,
      process.env['ELECTRON_RENDERER_URL'],
      join(import.meta.dirname, '../renderer/index.html'),
    )
  registerHarnessIpc(
    ipcMain,
    harnessContract,
    {
      ...appHandlers(appSettings, () => ({
        name: app.getName(),
        version: app.getVersion(),
        platform: process.platform,
      })),
    },
    trusted,
  )
  registerKeptIpc(
    createKeptHandlers({
      claude,
      modules,
      machine,
      openTerminal,
      voices,
      dataFolder: { path: dataDir, reveal: (path) => shell.showItemInFolder(path) },
      diagnostics: createRealDiagnostics({ claude, modules, machine, errors: errorLog }),
    }),
    trusted,
  )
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
