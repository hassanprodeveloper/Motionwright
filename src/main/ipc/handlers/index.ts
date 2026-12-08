import type { MachineInfo } from '@shared/modules'
import type { ClaudeService } from '../../claude/service'
import type { ModuleService } from '../../modules/service'
import type { SettingsStore } from '../../settings/store'
import type { IpcHandlers } from '../register'
import { appHandlers } from './app'
import { claudeHandlers } from './claude'
import { moduleHandlers } from './modules'

type Services = {
  claude: ClaudeService
  store: SettingsStore
  modules: ModuleService
  machine: () => Promise<MachineInfo>
  openTerminal: () => void
}

/** Compose per-domain handler groups here. TypeScript errors if a contract channel is missing. */
export const createHandlers = ({
  claude,
  store,
  modules,
  machine,
  openTerminal,
}: Services): IpcHandlers => ({
  ...appHandlers,
  ...claudeHandlers(claude, store, openTerminal),
  ...moduleHandlers(modules, machine),
})
