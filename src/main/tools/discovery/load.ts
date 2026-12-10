import type { ToolOutcome } from '@shared/tools/manifest'
import { notImplemented } from '../../harness/not-implemented'
import type { ToolContext } from '../types'
import type { DiscoveryDeps } from './index'
import type { LoadInput } from './schemas'

/**
 * `tools_load`. Per name: unknown → refused ("use tools_find"); tombstoned → refused with replacement;
 * not available → refused with the fix; core or already loaded → nothing to do; otherwise loaded.
 * New names are appended (order kept, no duplicates) in ONE `ctx.updateState(state => ({ loadedTools }))`
 * (function form, computed from the fresh state so parallel loads in one turn keep each other's tools);
 * refused past MAX_LOADED_TOOLS. `summary` lists loaded/refused names and says they are listed from the next turn
 * (use tools_run now). `detail` (≤ DETAIL_MAX) holds the skill of every pack named in the call — again
 * when already loaded, to recover after compaction — and each accepted tool's input JSON Schema.
 * `error` only when nothing was accepted and something was refused.
 */
export async function runLoad(
  deps: DiscoveryDeps,
  input: LoadInput,
  ctx: ToolContext,
): Promise<ToolOutcome> {
  void deps
  void input
  void ctx
  return notImplemented('tools_load')
}
