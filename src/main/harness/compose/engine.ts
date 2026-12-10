import type { Session } from '@shared/sessions'
import type { ClaudeService } from '../../claude/service'
import { childEnv } from '../../claude/probe'
import { createClaudeCliEngine } from '../../engine/claude-cli/adapter'
import type { Engine } from '../../engine/port'
import type { EngineSetup } from '../../engine/setup'

/** The Claude CLI engine on the user's own `claude`: path from the readiness check, usage to the setup. */
export const createClaudeEngine = (
  service: Pick<ClaudeService, 'getStatus'>,
  setup: Pick<EngineSetup, 'recordUsage'>,
): Engine =>
  createClaudeCliEngine({
    claudePath: async () => {
      const status = await service.getStatus()
      return status.state === 'ready' ? status.path : undefined
    },
    env: () => childEnv(),
    onLimits: (windows) => setup.recordUsage(windows),
  })

/** Picks the engine whose id is the session's `engine`; an unknown id is a plain error the turn reports. */
export const createEngineRegistry =
  (engines: readonly Engine[]) =>
  (session: Pick<Session, 'engine'>): Engine => {
    const engine = engines.find((e) => e.capabilities.id === session.engine)
    if (!engine) throw new Error(`The engine "${session.engine}" is not available in this app.`)
    return engine
  }
