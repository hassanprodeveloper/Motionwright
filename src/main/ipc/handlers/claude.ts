import { installerInvocation } from '@shared/claude-install'
import type { ClaudeService } from '../../claude/service'
import type { IpcHandlers } from '../register'

export const claudeHandlers = (
  claude: ClaudeService,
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
> => ({
  'claude:status': () => claude.getStatus(),
  'claude:recheck': () => claude.recheck(),
  'claude:usage': () => claude.getUsage(),
  'claude:login': () => claude.login(),
  'claude:install': () => claude.install(),
  'claude:update': () => claude.update(),
  'claude:openTerminal': () => openTerminal(),
  'claude:installCommand': () => installerInvocation(process.platform)?.display ?? null,
})
