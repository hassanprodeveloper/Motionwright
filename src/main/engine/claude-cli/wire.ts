import { homedir } from 'node:os'
import { candidatePaths, existingFiles } from '../../claude/locate'
import { createRun } from '../../claude/probe'
import { createClaudeService } from '../../claude/service'
import type { ClaudeService } from '../../claude/service'
import { openTerminal, sendEvent } from '../../claude/wire'
import type { SettingsStore } from '../../settings/store'
import type { EngineSetup } from '../setup'
import { createClaudeCliSetup } from './setup'

/**
 * Real-process wiring of the Claude engine setup (Phase 2 replaces `createRealClaudeService` with this).
 * Status and usage changes push `engine:*` events, and the kept `claude:*` events until Phase 2 removes them.
 */
export function createRealEngineSetup(store: SettingsStore): {
  setup: EngineSetup
  service: ClaudeService
} {
  const service = createClaudeService({
    store,
    run: createRun(10_000),
    loginRun: createRun(5 * 60_000),
    installRun: createRun(10 * 60_000),
    platform: process.platform,
    findCandidates: async (savedPath) =>
      existingFiles(
        candidatePaths({
          platform: process.platform,
          home: homedir(),
          pathEnv: process.env['PATH'] ?? '',
          appData: process.env['APPDATA'],
          savedPath,
        }),
      ),
    onChange: (status) => {
      sendEvent('engine:statusChanged', status)
      sendEvent('claude:statusChanged', status)
    },
    onUsageChange: (usage) => {
      sendEvent('engine:usageChanged', usage)
      sendEvent('claude:usageChanged', usage)
    },
  })
  const setup = createClaudeCliSetup({ service, openTerminal, platform: process.platform })
  return { setup, service }
}
