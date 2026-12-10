import type { MachineInfo } from '@shared/modules'
import type { ClaudeService } from '../../claude/service'
import type { DiagnosticsService } from '../../diagnostics/service'
import type { ModuleService } from '../../modules/service'
import type { VoicesService } from '../../voices/service'
import type { IpcHandlers } from '../register'
import { appDataHandlers } from './appdata'
import type { DataFolder } from './appdata'
import { claudeHandlers } from './claude'
import { diagnosticsHandlers } from './diagnostics'
import { moduleHandlers } from './modules'
import { voicesHandlers } from './voices'

type Services = {
  claude: ClaudeService
  modules: ModuleService
  machine: () => Promise<MachineInfo>
  openTerminal: () => void
  diagnostics: DiagnosticsService
  voices: VoicesService
  /** The folder the app keeps its data in, and how to show it (spec 036). */
  dataFolder: DataFolder
}

/** Handlers for the kept domains. Harness channels go through `ipc/harness/register.ts`. */
export const createKeptHandlers = (s: Services): IpcHandlers => ({
  ...appDataHandlers(s.dataFolder),
  ...claudeHandlers(s.claude, s.openTerminal),
  ...moduleHandlers(s.modules, s.machine),
  ...diagnosticsHandlers(s.diagnostics),
  ...voicesHandlers(s.voices),
})
