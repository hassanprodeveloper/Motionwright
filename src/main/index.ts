import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { app, BrowserWindow, session, shell, systemPreferences } from 'electron'
import { createRealAttachments } from './attachments/wire'
import { createRealMedia, createRealMediaStore } from './library/media-wire'
import { createBrandWiring } from './brand/attach'
import { createRealBrief } from './brief/wire'
import { createRealBrand, createRealBrandStore } from './brand/wire'
import { createRealBrandSession } from './brand-session/wire'
import { createRealChat } from './chat/wire'
import { createRealCollections, createRealCollectionStore } from './collections/wire'
import { createRealGallery } from './gallery/wire'
import { createRealClaudeService, openTerminal } from './claude/wire'
import { installErrorLog } from './diagnostics/error-log'
import { createRealDiagnostics } from './diagnostics/wire'
import { createHandlers } from './ipc/handlers'
import { registerIpc } from './ipc/register'
import { registerMediaProtocol, registerMediaScheme } from './media/protocol'
import { createRealSpeech } from './audio/speech-wire'
import { createRealSample } from './audio/sample-wire'
import { createRealAudio } from './audio/wire'
import { createRealLibrary, createRealLibraryStore, createRealOwnVoices } from './library/wire'
import { createRealModules } from './modules/wire'
import { createRealRenderer } from './render/wire'
import { builtIndexUrl, installPermissions } from './permissions'
import { bundledBrain } from './platform'
import { createPlatformWiring } from './platform/wiring'
import { createRealResearch } from './research/wire'
import { createActivityService } from './activity/service'
import { createSettingsStore } from './settings/store'
import { createRealStillExporter } from './still/wire'
import { createRealStorage } from './storage/wire'
import { createMainWindow } from './window'
import { createVoiceoverService } from './voiceover/service'

const errorLog = installErrorLog() // recent main-process errors for "Copy diagnostics"
app.setName('Motionwright')
registerMediaScheme() // must run before the app is ready (ADR 0016)

void app.whenReady().then(async () => {
  const dockIcon = join(import.meta.dirname, '../../resources/icon.png')
  if (process.platform === 'darwin' && existsSync(dockIcon)) app.dock?.setIcon(dockIcon)
  registerMediaProtocol()
  installPermissions(session.defaultSession, {
    devUrl: process.env['ELECTRON_RENDERER_URL'],
    indexUrl: builtIndexUrl(import.meta.dirname),
    platform: process.platform,
    askMac: () => systemPreferences.askForMediaAccess('microphone'),
  }) // microphone for our own page only, nothing else (ADR 0020)
  const store = createSettingsStore(app.getPath('userData'))
  await store.load()
  const claude = createRealClaudeService(store)
  // Removing a tool waits while any generation is busy; set once the chat exists.
  let anyBusy: () => Promise<boolean> = async () => false
  const { modules, machine, voices } = createRealModules(() => anyBusy())
  const libraryStore = createRealLibraryStore()
  const mediaStore = createRealMediaStore()
  const brandStore = createRealBrandStore()
  const collectionStore = createRealCollectionStore()
  const speech = createRealSpeech()
  const sample = createRealSample()
  const {
    generations,
    chat: generationChat,
    versions,
    research,
    agent,
    attachments,
  } = await createRealChat(
    claude,
    createRealRenderer(),
    ({ generations, versions }) =>
      createRealAudio({ library: libraryStore, generations, versions, speech, sample }),
    createRealStillExporter(),
    (generations) => createBrandWiring({ store: brandStore, generations }),
    (generations) => createRealResearch({ generations, settings: store, claude }),
    createPlatformWiring({ settings: store, brain: bundledBrain() }),
    async (id) => (await collectionStore.get(id))?.name,
    (generations) =>
      createRealAttachments({
        generations,
        media: { read: (id) => mediaStore.read(id) },
      }),
  )
  const gallery = createRealGallery({
    generations,
    versions,
    chat: generationChat,
    collectionNameOf: async (id) => (await collectionStore.get(id))?.name,
  })
  const library = createRealLibrary({
    store: libraryStore,
    generations,
  })
  const brand = createRealBrand({ store: brandStore, generations, collections: collectionStore })
  const { service: brandSession, chat, fonts } = createRealBrandSession({
    agent,
    claude,
    settings: store,
    brand,
    brandStore,
    generationChat,
    attachments,
  })
  anyBusy = async () => (await generations.list()).some((g) => chat.isBusy(g.id))
  const storage = createRealStorage({
    generations,
    versions,
    chat,
    library: libraryStore,
    media: mediaStore,
  })
  void storage.start()
  const briefs = createRealBrief({ generations, library: libraryStore, chat })
  const collections = createRealCollections({
    store: collectionStore,
    generations,
    brandStore,
    briefs,
    chat,
    gallery,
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
      attachments,
      media: createRealMedia({ store: mediaStore, generations }),
      versions,
      gallery,
      library,
      brand,
      brandSession,
      fonts,
      briefs,
      openSource: async (id, url) => {
        if (!research) throw new Error('Research is not available.')
        await research.openSource(id, url)
      },
      activity: createActivityService(generations),
      dataFolder: {
        path: join(app.getPath('userData'), 'data'),
        reveal: (path) => shell.showItemInFolder(path),
      },
      storage,
      collections: collections.service,
      collectionStart: collections.start,
      voices,
      ownVoices: createRealOwnVoices(libraryStore),
      voiceover: createVoiceoverService({
        generations,
        versions,
        refresh: (id) => chat.refreshVoiceover(id),
        sample,
        cancel: (id) => chat.cancelVoiceover(id),
      }),
      diagnostics: createRealDiagnostics({
        claude,
        modules,
        machine,
        generations,
        versions,
        errors: errorLog,
      }),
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
