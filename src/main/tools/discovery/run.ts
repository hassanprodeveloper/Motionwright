import type { ToolOutcome } from '@shared/tools/manifest'
import { DISCOVERY_TOOLS } from '@shared/tools/platform'
import { dispatch } from '../mcp/dispatch'
import type { ToolContext } from '../types'
import type { DiscoveryDeps } from './index'
import type { RunInput } from './schemas'

const isDiscovery = (name: string): boolean => (DISCOVERY_TOOLS as readonly string[]).includes(name)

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
  const { name } = input
  if (isDiscovery(name))
    return {
      status: 'error',
      error: `${name} cannot be called through tools_run.`,
      fix: `Call ${name} directly.`,
    }
  const known = deps.catalog.get(name)
  const loaded = ctx.session.state.loadedTools.includes(name)
  if (known && !known.core && !loaded)
    return {
      status: 'error',
      error: `${name} is not loaded in this session.`,
      fix: `Call tools_load with ["${name}"] first, then run it.`,
    }
  // Unknown and tombstoned names get dispatch's own refusal (tools_find hint or the replacement).
  return dispatch(deps, name, input.input, ctx)
}
