import type { ToolOutcome } from '@shared/tools/manifest'
import { notImplemented } from '../../harness/not-implemented'
import type { ToolContext } from '../types'
import type { DiscoveryDeps } from './index'
import type { RunInput } from './schemas'

/**
 * `tools_run`: refuses discovery tools (no recursion) and tools that are neither core nor in
 * `loadedTools` (fix: call tools_load first); otherwise returns `dispatch(name, input, ctx)` unchanged,
 * so validation, availability, tombstones and errors behave exactly like a native call.
 */
export async function runRun(
  deps: DiscoveryDeps,
  input: RunInput,
  ctx: ToolContext,
): Promise<ToolOutcome> {
  void deps
  void input
  void ctx
  return notImplemented('tools_run')
}
