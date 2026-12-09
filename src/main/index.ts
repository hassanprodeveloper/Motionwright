import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { app, BrowserWindow } from 'electron'
import { createBrandWiring } from './brand/attach'
import { createRealBrand, createRealBrandStore } from './brand/wire'
import { createRealBrandSession } from './brand-session/wire'
import { createRealChat } from './chat/wire'
import { createRealGallery } from './gallery/wire'
import { createRealClaudeService, openTerminal } from './claude/wire'
import { createHandlers } from './ipc/handlers'
import { registerIpc } from './ipc/register'
import { registerMediaProtocol, registerMediaScheme } from './media/protocol'
import { createRealSpeech } from './audio/speech-wire'
import { createRealAudio } from './audio/wire'
import { createRealLibrary, createRealLibraryStore } from './library/wire'
import { createRealModules } from './modules/wire'
import { createRealRenderer } from './render/wire'
import { createRealResearch } from './research/wire'
import { createSettingsStore } from './settings/store'
import { createRealStillExporter } from './still/wire'
import { createMainWindow } from './window'

app.setName('Motionwright')
registerMediaScheme() // must run before the app is ready (ADR 0016)

void app.whenReady().then(async () => {
  const dockIcon = join(import.meta.dirname, '../../resources/icon.png')
  if (process.platform === 'darwin' && existsSync(dockIcon)) app.dock?.setIcon(dockIcon)
  registerMediaProtocol()
  const store = createSettingsStore(app.getPath('userData'))
  await store.load()
  const claude = createRealClaudeService(store)
  const { modules, machine } = createRealModules()
  const libraryStore = createRealLibraryStore()
  const brandStore = createRealBrandStore()
  const speech = createRealSpeech()
  const {
    generations,
    chat: generationChat,
    versions,
    research,
    agent,
  } = await createRealChat(
    claude,
    createRealRenderer(),
    ({ generations, versions }) =>
      createRealAudio({ library: libraryStore, generations, versions, speech }),
    createRealStillExporter(),
    (generations) => createBrandWiring({ store: brandStore, generations }),
    (generations) => createRealResearch({ generations, settings: store, claude }),
  )
  const gallery = createRealGallery({ generations, versions, chat: generationChat })
  const library = createRealLibrary({
    store: libraryStore,
    generations,
    presetsReady: async () => (await speech.voice()) !== undefined,
  })
  const brand = createRealBrand({ store: brandStore, generations })
  const { service: brandSession, chat } = createRealBrandSession({
    agent,
    claude,
    settings: store,
    brand,
    brandStore,
    generationChat,
  })
  registerIpc(
    createHandlers({
      claude,
      store,
      modules,
      machine,
      openTerminal,
      generations,
      chat,
      versions,
      gallery,
      library,
      brand,
      brandSession,
      openSource: async (id, url) => {
        if (!research) throw new Error('Research is not available.')
        await research.openSource(id, url)
      },
    }),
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
