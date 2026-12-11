import { installerInvocation } from '@shared/claude-install'
import type { ClaudeService } from '../../claude/service'
import type { EngineSetup } from '../setup'
import { CLAUDE_CLI_CAPABILITIES } from './adapter'

export type ClaudeCliSetupDeps = {
  /** The kept Claude service (`src/main/claude/**`, Phase 0 keeps it in place). */
  service: ClaudeService
  /** Opens a terminal for the guided install fallback. */
  openTerminal: () => void
  platform: string
}

/**
 * `EngineSetup` for the Claude CLI engine (spec 047 AC-33): a one-to-one wrapper over the kept Claude
 * service, so `engine:*` behaves exactly like the old `claude:*` channels.
 */
export const createClaudeCliSetup = ({
  service,
  openTerminal,
  platform,
}: ClaudeCliSetupDeps): EngineSetup => ({
  info: () => CLAUDE_CLI_CAPABILITIES,
  getStatus: () => service.getStatus(),
  recheck: () => service.recheck(),
  login: () => service.login(),
  install: () => service.install(),
  update: () => service.update(),
  getUsage: () => service.getUsage(),
  recordUsage: (windows) => service.recordUsage(windows),
  openTerminal,
  installCommand: () => installerInvocation(platform)?.display ?? null,
})
