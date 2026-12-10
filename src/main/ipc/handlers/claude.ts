import { installerInvocation } from '@shared/claude-install'
import type { ClaudeService } from '../../claude/service'
import type { SettingsStore } from '../../settings/store'
import type { IpcHandlers } from '../register'

export const claudeHandlers = (
  claude: ClaudeService,
  store: SettingsStore,
  openTerminal: () => void,
): Pick<
  IpcHandlers,
  | 'claude:status'
  | 'claude:recheck'
  | 'claude:usage'
  | 'claude:login'
  | 'claude:install'
  | 'claude:update'
  | 'claude:openTerminal'
  | 'claude:installCommand'
  | 'settings:get'
  | 'settings:completeSetup'
> => ({
  'claude:status': () => claude.getStatus(),
  'claude:recheck': () => claude.recheck(),
  'claude:usage': () => claude.getUsage(),
  'claude:login': () => claude.login(),
  'claude:install': () => claude.install(),
  'claude:update': () => claude.update(),
  'claude:openTerminal': () => openTerminal(),
  'claude:installCommand': () => installerInvocation(process.platform)?.display ?? null,
  'settings:get': () => store.load(),
  'settings:completeSetup': () => store.update((s) => ({ ...s, setupDone: true })),
})
