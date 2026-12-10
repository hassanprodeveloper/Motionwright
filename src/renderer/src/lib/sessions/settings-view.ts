import type { EngineStatus } from '@shared/ipc/harness/contract-engine'
import { notImplemented } from './not-implemented'

/** AC-48: the "Turns at once" choices: 1..MAX_CONCURRENT_TURNS_LIMIT, the default (3) labelled "3 (default)". */
export function turnOptions(): { value: number; label: string }[] {
  return notImplemented('turnOptions')
}

export type EngineAction = 'recheck' | 'install' | 'update' | 'login'

/**
 * AC-49: Setup's engine card, ported from the old ReadinessScreen/ClaudePanel onto W1's `engine:*`:
 * ready → "Claude Code <version> is ready" (+ plan), not-installed → Install, outdated → Update
 * ("needs <minimum> or newer"), not-signed-in → Sign in, broken → the reason and Re-check. Every state
 * offers Re-check; `isReady` gates "Continue" on the readiness screen.
 */
export function engineView(status: EngineStatus | null): {
  title: string
  detail?: string
  tone: 'success' | 'warning' | 'error' | 'neutral'
  actions: EngineAction[]
  isReady: boolean
} {
  return notImplemented(`engineView(${status?.state ?? 'checking'})`)
}
