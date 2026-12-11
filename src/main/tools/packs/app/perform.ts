import type { z } from 'zod'
import { harnessContract } from '@shared/ipc/harness/contract'
import { modulesContract } from '@shared/ipc/contract-modules'
import type { ActionDef, Args, AppPorts } from './types'

const CONTRACTS: Record<string, { input: z.ZodType }> = { ...harnessContract, ...modulesContract }

export type Parsed = { ok: true; input: Args } | { ok: false; error: string }

/** Parses the agent's args with the channel's own Zod input (or the action's override). */
export function parseArgs(def: ActionDef, args: Args): Parsed {
  const schema = def.schema ?? CONTRACTS[def.channel]?.input
  if (!schema) return { ok: false, error: `No contract for ${def.channel}.` }
  // A channel without input (z.void) wants undefined, not {}.
  const first =
    Object.keys(args).length === 0 ? schema.safeParse(undefined) : schema.safeParse(args)
  const result = first.success ? first : schema.safeParse(args)
  if (!result.success)
    return {
      ok: false,
      error: result.error.issues
        .map((i) => `${i.path.join('.') || 'args'}: ${i.message}`)
        .join('; '),
    }
  return { ok: true, input: (result.data ?? {}) as Args }
}

export type Performed = { ok: true; summary: string; data: unknown } | { ok: false; error: string }

export type Who = { actor: 'agent' | 'user'; sessionId: string; tool: string; action: string }

/**
 * Runs one action through the same handler the UI uses and writes it to the Activity log (AC-1, AC-14).
 * `input` is already parsed. The plain-words line is made first, so a delete can still name its target.
 */
export async function perform(
  def: ActionDef,
  input: Args,
  who: Who,
  ports: AppPorts,
): Promise<Performed> {
  const summary = await Promise.resolve(def.say(input, ports.invoke)).catch(() => def.channel)
  const entry = { at: ports.now(), ...who, summary }
  try {
    const data = def.run ? await def.run(input, ports) : await ports.invoke(def.channel, input)
    await ports.log({ ...entry, ok: true }).catch(() => undefined)
    return { ok: true, summary, data }
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e)
    await ports.log({ ...entry, ok: false, error }).catch(() => undefined)
    return { ok: false, error }
  }
}
