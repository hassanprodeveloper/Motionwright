import { existsSync } from 'node:fs'
import { join } from 'node:path'
import {
  app,
  BrowserWindow,
  ipcMain,
  safeStorage,
  session,
  shell,
  systemPreferences,
} from 'electron'
import { createAppSettings, settingsBackend } from './boot/app-settings'
import { cipherFromSafeStorage } from './dictation/cloud/secret-file'
import { createRealEngineSetup } from './engine/claude-cli/wire'
import { installErrorLog } from './diagnostics/error-log'
import { createRealDiagnostics } from './diagnostics/wire'
import { createAudioPorts } from './dictation/audio-port'
import { mayUseMicrophone } from './dictation/media-permission'
import { createMicAccess } from './dictation/mic-permission'
import { createModuleChanges } from './dictation/module-changes'
import { discardWhenRendererGone } from './dictation/renderer-lifetime'
import { createClaudeEngine, createHarness } from './harness/compose'
import type { Push } from './harness/events'
import { createNative } from './harness/compose/native'
import { createKeptHandlers } from './ipc/handlers'
import { createBrandKitStore } from './tools/packs/brand-kit/store'
import { createVoiceUsage } from './voices/usage'
import { registerChannels } from './ipc/harness/register'
import { registerKeptIpc } from './ipc/register'
import { harnessContract } from '@shared/ipc/harness/contract'
import { registerMediaProtocol, registerMediaScheme } from './media/protocol'
import { createRealModules } from './modules/wire'
import { builtIndexUrl, installPermissions } from './permissions'
import { createSettingsStore } from './settings/store'
import { electronSystem } from './system/electron-system'
import { processHost } from './verify/process'
import { createMainWindow } from './window'
import { isAppUrl } from './window-guards'

const errorLog = installErrorLog() // recent main-process errors for "Copy diagnostics"
app.setName('Motionwright')
registerMediaScheme() // must run before the app is ready (ADR 0016)

/** Sends one harness push event to every window. */
const push: Push = (event, payload) => {
  for (const win of BrowserWindow.getAllWindows()) win.webContents.send(event, payload)
}

/** Boot (BUILD-PLAN phase 2): kept services, then `createHarness` with the real W1 to W7 services. */
void app.whenReady().then(async () => {
  const dockIcon = join(import.meta.dirname, '../../resources/icon.png')
  if (process.platform === 'darwin' && existsSync(dockIcon)) app.dock?.setIcon(dockIcon)
  registerMediaProtocol()
  installPermissions(session.defaultSession, {
    devUrl: process.env['ELECTRON_RENDERER_URL'],
    indexUrl: builtIndexUrl(import.meta.dirname),
    platform: process.platform,
    askMac: () => systemPreferences.askForMediaAccess('microphone'),
  }) // microphone for our own page only, nothing else (ADR 0026)
  const root = app.getPath('userData')
  const store = createSettingsStore(root)
  await store.load()
  const dataDir = join(root, 'data')
  const { setup, service: claude } = createRealEngineSetup(store)
  const moduleChanges = createModuleChanges()
  const { modules, machine, voices, ownVoices, toolsDir } = createRealModules(
    undefined,
    moduleChanges.emit,
  )
  const appSettings = createAppSettings(settingsBackend(store))
  await appSettings.load()
  // Only the app's own page may call IPC (security review L5).
  const trusted = (url: string): boolean =>
    isAppUrl(
      url,
      process.env['ELECTRON_RENDERER_URL'],
      join(import.meta.dirname, '../renderer/index.html'),
    )
  const audioPorts = createAudioPorts()
  const harness = await createHarness({
    speech: {
      modules,
      toolsDir,
      moduleChanges: moduleChanges.subscribe,
      mic: createMicAccess(systemPreferences, (url) => shell.openExternal(url)),
      ports: audioPorts,
    },
    dataDir,
    root,
    appVersion: app.getVersion(),
    push,
    settings: appSettings,
    modules,
    moduleControl: { modules, machine },
    engineSetup: setup,
    dictationCipher: cipherFromSafeStorage(safeStorage),
    engines: [createClaudeEngine(claude, setup)],
    host: processHost,
    native: createNative(processHost, (id) => modules.pathOf(id)),
    system: electronSystem,
    appInfo: () => ({
      name: app.getName(),
      version: app.getVersion(),
      platform: process.platform,
    }),
    log: (message, error) => errorLog.add(`${message}${error ? `: ${error}` : ''}`),
  })
  // Boot order: wipeLegacyData → queue.recover → bootHarness → startAutoResume.
  await harness.start().catch((e: unknown) => errorLog.add(`harness start failed: ${e}`))
  registerChannels(ipcMain, harnessContract, harness.handlers, trusted)
  // The preload posts a dictation's audio port just before its `dictation:start`, on the same ordered pipe.
  ipcMain.on('dictation:audioPort', (event, sessionId: unknown) => {
    const port = event.ports[0]
    if (!port) return
    if (typeof sessionId !== 'string' || !trusted(event.senderFrame?.url ?? '')) port.close()
    else audioPorts.hold(sessionId, port)
  })
  // The microphone is for the app's own page alone, and never the camera (spec 060).
  const allowMic = (permission: string, url: string, mediaTypes?: readonly string[]): boolean =>
    mayUseMicrophone({ permission, requestingUrl: url, mediaTypes }, (u) =>
      isAppUrl(
        u,
        process.env['ELECTRON_RENDERER_URL'],
        join(import.meta.dirname, '../renderer/index.html'),
      ),
    )
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback, details) =>
    callback(
      allowMic(
        permission,
        details.requestingUrl,
        'mediaTypes' in details ? details.mediaTypes : undefined,
      ),
    ),
  )
  session.defaultSession.setPermissionCheckHandler((_wc, permission, origin, details) =>
    allowMic(
      permission,
      origin,
      'mediaType' in details && details.mediaType ? [details.mediaType] : undefined,
    ),
  )
  app.on('browser-window-created', (_event, win) =>
    discardWhenRendererGone(win, () => void harness.discardDictations()),
  )
  app.on('browser-window-focus', () => harness.warmUpDictation())
  registerKeptIpc(
    createKeptHandlers({
      modules,
      machine,
      voices,
      ownVoices,
      voiceUsage: createVoiceUsage(createBrandKitStore(dataDir)),
      dataFolder: { path: dataDir, reveal: (path) => shell.showItemInFolder(path) },
      diagnostics: createRealDiagnostics({
        claude,
        modules,
        machine,
        errors: errorLog,
        counts: async () => ({
          sessions: (await harness.store.list()).length,
          outputs: (await harness.outputs.list()).length,
        }),
      }),
    }),
    trusted,
  )
  createMainWindow()
  void modules.recheckAll()
  void claude.recheck() // health check at every launch (ADR 0004)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
  })
  // Quit order: auto-resume stops, then the queue shuts down (running jobs become interrupted).
  let quitting = false
  app.on('before-quit', (event) => {
    if (quitting) return
    event.preventDefault()
    quitting = true
    void harness.stop().finally(() => app.quit())
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
