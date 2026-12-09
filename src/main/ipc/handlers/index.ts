import type { MachineInfo } from '@shared/modules'
import type { BrandService } from '../../brand/service'
import type { BriefService } from '../../brief/service'
import type { ChatService } from '../../chat/types'
import type { GalleryService } from '../../gallery/service'
import type { GenerationStore } from '../../generations/store'
import type { ClaudeService } from '../../claude/service'
import type { LibraryService } from '../../library/service'
import type { ModuleService } from '../../modules/service'
import type { SettingsStore } from '../../settings/store'
import type { VersionStore } from '../../versions/store'
import type { IpcHandlers } from '../register'
import { appHandlers } from './app'
import { brandHandlers } from './brand'
import { briefHandlers } from './brief'
import { chatHandlers } from './chat'
import { claudeHandlers } from './claude'
import { galleryHandlers } from './gallery'
import { generationHandlers } from './generations'
import { libraryHandlers } from './library'
import { moduleHandlers } from './modules'
import { presetHandlers } from './presets'
import { renderHandlers } from './render'
import { researchHandlers } from './research'
import { versionHandlers } from './versions'

type Services = {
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
  briefs: BriefService
  /** Opens a saved research source in the browser (spec 011). */
  openSource: (id: string, url: string) => Promise<void>
}

/** Compose per-domain handler groups here. TypeScript errors if a contract channel is missing. */
export const createHandlers = ({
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
  briefs,
  openSource,
}: Services): IpcHandlers => ({
  ...appHandlers,
  ...claudeHandlers(claude, store, openTerminal),
  ...moduleHandlers(modules, machine),
  ...generationHandlers(generations, briefs),
  ...chatHandlers(chat),
  ...renderHandlers(chat),
  ...versionHandlers(versions, chat),
  ...galleryHandlers(gallery),
  ...libraryHandlers(library),
  ...brandHandlers(brand),
  ...briefHandlers(briefs),
  ...researchHandlers({ settings: store, generations, openSource }),
  ...presetHandlers(generations),
})
