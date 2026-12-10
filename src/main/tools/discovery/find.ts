import type { ToolOutcome } from '@shared/tools/manifest'
import { notImplemented } from '../../harness/not-implemented'
import type { ToolContext } from '../types'
import type { DiscoveryDeps } from './index'
import type { FindInput } from './schemas'

/**
 * `tools_find`: catalog search for the session (loaded flags from `ctx.session.state.loadedTools`).
 * `ok` with the cards as JSON in `summary`; no hits → `ok` saying so and suggesting other words.
 */
export async function runFind(
  deps: DiscoveryDeps,
  input: FindInput,
  ctx: ToolContext,
): Promise<ToolOutcome> {
  void deps
  void input
  void ctx
  return notImplemented('tools_find')
}
