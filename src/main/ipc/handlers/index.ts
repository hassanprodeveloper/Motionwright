import type { MachineInfo } from '@shared/modules'
import type { AttachmentService } from '../../attachments/service'
import type { BrandService } from '../../brand/service'
import type { BrandSessionService } from '../../brand-session/service'
import type { BriefService } from '../../brief/service'
import type { CollectionService } from '../../collections/service'
import type { ChatService } from '../../chat/types'
import type { DiagnosticsService } from '../../diagnostics/service'
import type { FontsService } from '../../fonts/service'
import type { GalleryService } from '../../gallery/service'
import type { GenerationStore } from '../../generations/store'
import type { ClaudeService } from '../../claude/service'
import type { MediaService } from '../../library/media-service'
import type { LibraryService } from '../../library/service'
import type { ModuleService } from '../../modules/service'
import type { SettingsStore } from '../../settings/store'
import type { StorageService } from '../../storage/service'
import type { VersionStore } from '../../versions/store'
import type { OwnVoices } from '../../voices/own'
import type { VoicesService } from '../../voices/service'
import type { VoiceoverService } from '../../voiceover/service'
import type { IpcHandlers } from '../register'
import type { ActivityService } from '../../activity/service'
import { activityHandlers } from './activity'
import { appHandlers } from './app'
import { attachmentHandlers } from './attachments'
import { appDataHandlers } from './appdata'
import type { DataFolder } from './appdata'
import { brandHandlers } from './brand'
import { brandSessionHandlers } from './brand-session'
import { briefHandlers } from './brief'
import { chatHandlers } from './chat'
import { collectionHandlers } from './collections'
import { claudeHandlers } from './claude'
import { diagnosticsHandlers } from './diagnostics'
import { fontsHandlers } from './fonts'
import { galleryHandlers } from './gallery'
import { generationHandlers } from './generations'
import { libraryHandlers } from './library'
import { mediaHandlers } from './media'
import { moduleHandlers } from './modules'
import { platformHandlers } from './platform'
import { presetHandlers } from './presets'
import { renderHandlers } from './render'
import { researchHandlers } from './research'
import { storageHandlers } from './storage'
import { versionHandlers } from './versions'
import { voiceoverHandlers } from './voiceover'
import { voicesHandlers } from './voices'

type Services = {
  attachments: AttachmentService
  media: MediaService
  claude: ClaudeService
  store: SettingsStore
  modules: ModuleService
  machine: () => Promise<MachineInfo>
  openTerminal: () => void
  generations: GenerationStore
  chat: ChatService
  versions: VersionStore
  gallery: GalleryService
  library: LibraryService
  brand: BrandService
  brandSession: BrandSessionService
  fonts: FontsService
  briefs: BriefService
  /** Opens a saved research source in the browser (spec 011). */
  openSource: (id: string, url: string) => Promise<void>
  storage: StorageService
  collections: CollectionService
  collectionStart: Parameters<typeof generationHandlers>[2]
  diagnostics: DiagnosticsService
  voiceover: VoiceoverService
  voices: VoicesService
  ownVoices: OwnVoices
  /** The folder the app keeps its data in, and how to show it (spec 036). */
  dataFolder: DataFolder
  activity: ActivityService
}

/** Compose per-domain handler groups here. TypeScript errors if a contract channel is missing. */
export const createHandlers = ({
  attachments,
  media,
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
  fonts,
  briefs,
  openSource,
  storage,
  collections,
  collectionStart,
  diagnostics,
  voiceover,
  voices,
  ownVoices,
  dataFolder,
  activity,
}: Services): IpcHandlers => ({
  ...appHandlers,
  ...activityHandlers(activity),
  ...appDataHandlers(dataFolder),
  ...claudeHandlers(claude, store, openTerminal),
  ...moduleHandlers(modules, machine),
  ...generationHandlers(generations, briefs, collectionStart),
  ...chatHandlers(chat),
  ...attachmentHandlers(attachments),
  ...renderHandlers(chat),
  ...versionHandlers(versions, chat),
  ...galleryHandlers(gallery),
  ...libraryHandlers(library),
  ...mediaHandlers(media),
  ...brandHandlers(brand),
  ...brandSessionHandlers(brandSession),
  ...fontsHandlers(fonts, brandSession),
  ...briefHandlers(briefs),
  ...researchHandlers({ settings: store, generations, openSource }),
  ...presetHandlers(generations),
  ...platformHandlers({ settings: store }),

  ...storageHandlers(storage),
  ...collectionHandlers(collections),
  ...diagnosticsHandlers(diagnostics),
  ...voiceoverHandlers(voiceover),
  ...voicesHandlers(voices, store, ownVoices),
})
