import type { Args, Invoke } from './types'

export const str = (a: Args, key: string): string => {
  const v = a[key]
  return typeof v === 'string' ? v : ''
}

const asRecord = (v: unknown): Args | undefined =>
  typeof v === 'object' && v !== null ? (v as Args) : undefined

/** A quoted name of a thing, looked up through a read channel; falls back to `fallback`. */
export async function nameOf(
  invoke: Invoke,
  channel: string,
  input: unknown,
  field: string,
  fallback: string,
): Promise<string> {
  try {
    const found = asRecord(await invoke(channel, input))
    const direct = found?.[field]
    const nested = asRecord(found?.['output'])?.[field]
    const name = typeof direct === 'string' ? direct : nested
    return typeof name === 'string' && name ? `"${name}"` : fallback
  } catch {
    return fallback
  }
}

/** Shortens any value to JSON the agent can read: long strings (data URLs, paths) are cut. */
export const compact = (value: unknown, max = 18_000): string => {
  const json = JSON.stringify(value, (_k, v: unknown) =>
    typeof v === 'string' && v.length > 200 ? `${v.slice(0, 200)}...` : v,
  )
  return json.length > max ? `${json.slice(0, max)}...` : json
}
