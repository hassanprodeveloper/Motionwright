import type { ElementKind } from '@shared/elements'
import type { AppInfo } from '@shared/ipc/harness/contract-app'
import type { ImageTools } from '../../assets/attachments/store'
import type { AppSettingsService } from '../../boot/app-settings'
import type { Probe } from '../../elements/rules'
import type { PackDefinition } from '../../tools/types'
import type { Engine } from '../../engine/port'
import type { EngineSetup } from '../../engine/setup'
import type { MachineInfo } from '@shared/modules'
import type { ModuleService } from '../../modules/types'
import type { FolderDialog, SaveDialog } from '../../outputs/export'
import type { CreativeHost } from '../../verify/host'
import type { AudioRunnerDeps, AudioToolDeps } from '../../tools/packs/audio/ports'
import type { ResearchDeps } from '../../tools/packs/research/ports'
import type { Clock } from '../../jobs/clock'
import type { Push } from '../events'
import type { SecretCipher } from '../../dictation/cloud/secret-file'
import type { SpeechDeps } from './dictation'
import type { SystemPort } from '../system'
import type { FontPorts } from './fonts'
import type { Overrides } from './overrides'

/** Native pieces main supplies (Electron dialogs, image codec); tests pass plain functions. */
export type Native = {
  imageTools: ImageTools
  saveFile: SaveDialog
  chooseFolder: FolderDialog
  /** Save dialog for the storage export zip; undefined when cancelled. */
  exportTarget: () => Promise<string | undefined>
  /** Open dialog for elements of this kind (several files). */
  pickElementFiles: (kind: ElementKind) => Promise<string[]>
  pickImages: () => Promise<string[]>
  /** Length and streams of a media file (ffprobe). */
  probe: Probe
}

/** Everything `createHarness` needs from outside the harness. */
export type HarnessDeps = {
  /** `<userData>/data`. */
  dataDir: string
  /** `<userData>`: holds `data/`, `tools/`, `settings.json`. */
  root: string
  appVersion: string
  push: Push
  settings: AppSettingsService
  modules: Pick<ModuleService, 'pathOf'>
  /** The module service and machine probe behind `app_modules` (spec 056); absent in tests that skip modules. */
  moduleControl?: { modules: ModuleService; machine: () => Promise<MachineInfo> }
  /** Engine setup service (status, login, usage) behind the `engine:*` channels. */
  engineSetup: EngineSetup
  /** The available engines; a session uses the one whose `capabilities.id` equals `session.engine`. */
  engines: readonly Engine[]
  /** Process runner and clock of the creative packs (`processHost` in production). */
  host: CreativeHost
  native: Native
  appInfo: () => AppInfo
  log: (message: string, error?: unknown) => void
  now?: () => number
  newId?: () => string
  /** Timers for waits and back-off (spec 054); the system clock when absent. */
  clock?: Clock
  /** Network state and wake-from-sleep (spec 054); always online when absent. */
  system?: SystemPort
  /** Streaming patch throttle (0 in tests). */
  throttleMs?: number
  /** OS keychain for the dictation cloud keys (Electron `safeStorage` in production); absent = stored unencrypted. */
  dictationCipher?: SecretCipher
  /** Test seams: replace the live engines of the audio pack and the web access of the research pack. */
  packPorts?: {
    audio?: { tools: AudioToolDeps; runners: AudioRunnerDeps }
    research?: Pick<ResearchDeps, 'searcher' | 'fetcher'>
  }
  /** On-device dictation (spec 060); without it the `dictation:*` channels answer "not built yet". */
  speech?: SpeechDeps
  /** Test seam: the network, system font list and font parser behind the font picker (spec 057). */
  fontPorts?: FontPorts
  /** Test seam: more packs (for example a resumable test runner) added after the default ones. */
  extraPacks?: PackDefinition[]
  /** Test seams for pieces another workstream has not built yet (see `overrides.ts`). */
  overrides?: Overrides
}
