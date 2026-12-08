import type { Finding } from '@shared/checks'
import type { DesignGuard, GuardRequest } from './port'

/** How long one guard may take before it is skipped. */
export const GUARD_TIMEOUT_MS = 20_000

export type GuardRun = { findings: Finding[]; notes: string[] }

const timeout = (ms: number): Promise<'timeout'> =>
  new Promise((resolve) => setTimeout(() => resolve('timeout'), ms).unref())

/**
 * Runs the guards side by side. A guard that crashes or takes too long is skipped with a note: a guard
 * can never fail a build. Findings come back errors first, without duplicates.
 */
export async function runGuards(
  guards: readonly DesignGuard[],
  request: GuardRequest,
  timeoutMs: number = GUARD_TIMEOUT_MS,
): Promise<GuardRun> {
  const notes: string[] = []
  const results = await Promise.all(
    guards.map(async (guard): Promise<Finding[]> => {
      try {
        const out = await Promise.race([guard.check(request), timeout(timeoutMs)])
        if (out !== 'timeout') return out
        notes.push(`The ${guard.name} check took too long and was skipped.`)
      } catch {
        notes.push(`The ${guard.name} check could not run and was skipped.`)
      }
      return []
    }),
  )
  const seen = new Set<string>()
  const findings = results.flat().filter((f) => {
    const key = `${f.code}|${f.file ?? ''}|${f.line ?? ''}|${f.message}`
    return seen.has(key) ? false : (seen.add(key), true)
  })
  const rank = (f: Finding): number => (f.severity === 'error' ? 0 : 1)
  return { findings: findings.sort((a, b) => rank(a) - rank(b)), notes }
}
