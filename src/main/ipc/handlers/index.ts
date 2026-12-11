import type { MachineInfo } from '@shared/modules'
import type { DiagnosticsService } from '../../diagnostics/service'
import type { ModuleService } from '../../modules/service'
import type { OwnVoices } from '../../voices/own'
import type { VoicesService } from '../../voices/service'
import type { IpcHandlers } from '../register'
import { appDataHandlers } from './appdata'
import type { DataFolder } from './appdata'
import { diagnosticsHandlers } from './diagnostics'
import { moduleHandlers } from './modules'
import { voicesHandlers } from './voices'

type Services = {
  modules: ModuleService
  machine: () => Promise<MachineInfo>
  diagnostics: DiagnosticsService
  voices: VoicesService
  ownVoices: OwnVoices
  /** Which brand kits use an own voice. */
  voiceUsage: (id: string) => Promise<string[]>
  /** The folder the app keeps its data in, and how to show it (spec 036). */
  dataFolder: DataFolder
}

/** Handlers for the kept domains. Harness channels go through `ipc/harness/register.ts`. */
export const createKeptHandlers = (s: Services): IpcHandlers => ({
  ...appDataHandlers(s.dataFolder),
  ...moduleHandlers(s.modules, s.machine),
  ...diagnosticsHandlers(s.diagnostics),
  ...voicesHandlers(s.voices, s.ownVoices, s.voiceUsage),
})
