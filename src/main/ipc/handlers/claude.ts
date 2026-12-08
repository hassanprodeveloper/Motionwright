import type { ClaudeService } from '../../claude/service'
import type { SettingsStore } from '../../settings/store'
import type { IpcHandlers } from '../register'

export const claudeHandlers = (
  claude: ClaudeService,
  store: SettingsStore,
): Pick<IpcHandlers, 'claude:status' | 'claude:recheck' | 'claude:login' | 'settings:get'> => ({
  'claude:status': () => claude.getStatus(),
  'claude:recheck': () => claude.recheck(),
  'claude:login': () => claude.login(),
  'settings:get': () => store.load(),
})
