import { randomBytes } from 'node:crypto'
import type { Args } from './types'

/** A confirmation waits this long for the user's click (spec 056 AC-3). */
export const CONFIRM_TTL_MS = 10 * 60 * 1000

export type PendingAction = {
  sessionId: string
  blockId: string
  tool: string
  action: string
  /** The exact input the card describes; the click runs this, nothing else. */
  input: Args
  expiresAt: number
}

export type TakeResult =
  { kind: 'ok'; pending: PendingAction } | { kind: 'expired' } | { kind: 'unknown' }

/**
 * One-time tokens for confirmation cards, in memory only: a restart forgets them, a token works once,
 * and it is bound to the session and card it was issued for.
 */
export function createConfirmStore(now: () => number, makeToken?: () => string) {
  const pending = new Map<string, PendingAction>()
  const newToken = makeToken ?? (() => randomBytes(24).toString('hex'))
  const sweep = (): void => {
    for (const [token, p] of pending) if (p.expiresAt <= now()) pending.delete(token)
  }
  return {
    issue: (entry: Omit<PendingAction, 'expiresAt'>): string => {
      sweep()
      const token = newToken()
      pending.set(token, { ...entry, expiresAt: now() + CONFIRM_TTL_MS })
      return token
    },
    /** Removes the token whatever the answer is, so it can never be used twice. */
    take: (token: string, sessionId: string, blockId: string): TakeResult => {
      const p = pending.get(token)
      if (!p || p.sessionId !== sessionId || p.blockId !== blockId) return { kind: 'unknown' }
      pending.delete(token)
      return p.expiresAt <= now() ? { kind: 'expired' } : { kind: 'ok', pending: p }
    },
    size: (): number => pending.size,
  }
}
export type ConfirmStore = ReturnType<typeof createConfirmStore>
