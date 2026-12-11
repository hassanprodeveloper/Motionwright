import { DETAIL_MAX, RESULT_SUMMARY_MAX, ToolOutcome } from '@shared/tools/manifest'
import { TRUNCATED_MARK } from '@shared/tools/platform'
import type { ToolCatalog } from '../catalog'
import type { Registry } from '../registry'
import type { ToolContext } from '../types'

export type DispatchDeps = { registry: Registry; catalog: ToolCatalog }

const FIX_MAX = 500
const LIMITS: Record<string, number> = {
  summary: RESULT_SUMMARY_MAX,
  error: RESULT_SUMMARY_MAX,
  fix: FIX_MAX,
  detail: DETAIL_MAX,
}

const fail = (error: string, fix?: string): ToolOutcome => ({
  status: 'error',
  error: truncate(error, RESULT_SUMMARY_MAX),
  ...(fix ? { fix: truncate(fix, FIX_MAX) } : {}),
})

const CANCELLED: ToolOutcome = { status: 'error', error: 'Cancelled.' }

/** Shortens text to `max` chars, ending with TRUNCATED_MARK when cut. */
export function truncate(text: string, max: number): string {
  return text.length <= max
    ? text
    : `${text.slice(0, max - TRUNCATED_MARK.length)}${TRUNCATED_MARK}`
}

/** Cuts over-long text fields of a raw outcome, then checks its shape. */
function settle(name: string, raw: unknown): ToolOutcome {
  const clipped =
    typeof raw === 'object' && raw !== null
      ? Object.fromEntries(
          Object.entries(raw).map(([k, v]) => {
            const max = LIMITS[k]
            return [k, max !== undefined && typeof v === 'string' ? truncate(v, max) : v]
          }),
        )
      : raw
  const parsed = ToolOutcome.safeParse(clipped)
  return parsed.success ? parsed.data : fail(`${name} returned an invalid result.`)
}

const message = (e: unknown): string => (e instanceof Error ? e.message : String(e)) || 'Failed.'

/** Refusal for a call that must not run (tombstone, unknown, unavailable), or undefined when it may run. */
export async function refusal(deps: DispatchDeps, name: string): Promise<ToolOutcome | undefined> {
  const tomb = deps.catalog.tombstone(name)
  if (tomb) {
    const use = tomb.replacedBy ? `; use ${tomb.replacedBy}` : ''
    const fix = tomb.replacedBy
      ? `Call ${tomb.replacedBy} instead.`
      : 'Search with tools_find for another tool.'
    return fail(`${name} was removed${use}. ${tomb.note}`, fix)
  }
  if (!deps.registry.tool(name))
    return fail(`There is no tool named ${name}.`, 'Search with tools_find for the right tool.')
  const availability = await deps.catalog.availability(name)
  if (availability.state === 'missing')
    return fail(`${name} cannot run on this computer yet.`, availability.fix)
  return undefined
}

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
  try {
    const refused = await refusal(deps, name)
    if (refused) return refused
    const found = deps.registry.tool(name)
    if (!found) return fail(`There is no tool named ${name}.`, 'Search with tools_find.')
    const input = found.tool.input.safeParse(rawInput ?? {})
    if (!input.success) {
      const fields = input.error.issues.map((i) => `${i.path.join('.') || 'input'}: ${i.message}`)
      return fail(`Invalid input for ${name}.`, `Fix these fields: ${fields.join('; ')}`)
    }
    if (ctx.signal.aborted) return CANCELLED
    const cancelled = new Promise<ToolOutcome>((resolve) =>
      ctx.signal.addEventListener('abort', () => resolve(CANCELLED), { once: true }),
    )
    const ran = found.tool.run(input.data, ctx).then(
      (raw) => (ctx.signal.aborted ? CANCELLED : settle(name, raw)),
      (e: unknown) => (ctx.signal.aborted ? CANCELLED : fail(message(e))),
    )
    return await Promise.race([ran, cancelled])
  } catch (e) {
    return fail(message(e))
  }
}
