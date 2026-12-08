import type { ClaudeService } from '../../claude/service'
import type { SettingsStore } from '../../settings/store'
import type { IpcHandlers } from '../register'
import { appHandlers } from './app'
import { claudeHandlers } from './claude'

type Services = { claude: ClaudeService; store: SettingsStore }

/** Compose per-domain handler groups here. TypeScript errors if a contract channel is missing. */
export const createHandlers = ({ claude, store }: Services): IpcHandlers => ({
  ...appHandlers,
  ...claudeHandlers(claude, store),
})
