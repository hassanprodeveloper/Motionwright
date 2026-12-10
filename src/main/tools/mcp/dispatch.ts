import type { ToolOutcome } from '@shared/tools/manifest'
import { notImplemented } from '../../harness/not-implemented'
import type { ToolCatalog } from '../catalog'
import type { Registry } from '../registry'
import type { ToolContext } from '../types'

export type DispatchDeps = { registry: Registry; catalog: ToolCatalog }

/**
 * Runs one tool call and always answers with a valid ToolOutcome; never throws (spec 048).
 * Order: tombstone → `error` "<name> was removed; use <replacedBy>" (fix names it, or tools_find);
 * unknown → `error`, fix "search with tools_find"; not available → `error` with the availability fix;
 * input fails Zod → `error`, fix lists `path: message` per issue; then `tool.run(input, ctx)`.
 * A throw becomes `error` with the message only (no stack); an aborted signal becomes `error`
 * "Cancelled."; an outcome that fails ToolOutcome becomes `error` "returned an invalid result".
 * Over-long `summary`/`error`/`fix` text is cut to its limit and ends with TRUNCATED_MARK.
 * The tool never runs in any refusal case.
 */
export async function dispatch(
  deps: DispatchDeps,
  name: string,
  rawInput: unknown,
  ctx: ToolContext,
): Promise<ToolOutcome> {
  void deps
  void name
  void rawInput
  void ctx
  return notImplemented('dispatch')
}

/** Shortens text to `max` chars, ending with TRUNCATED_MARK when cut. */
export function truncate(text: string, max: number): string {
  void text
  void max
  return notImplemented('truncate')
}
