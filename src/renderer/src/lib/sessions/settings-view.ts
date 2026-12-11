import type { EngineStatus } from '@shared/ipc/harness/contract-engine'
import { MAX_CONCURRENT_TURNS_LIMIT } from '@shared/ipc/harness/contract-app'
import { DEFAULT_MAX_CONCURRENT_TURNS } from '@shared/sessions'

/** AC-48: the "Turns at once" choices: 1..MAX_CONCURRENT_TURNS_LIMIT, the default (3) labelled "3 (default)". */
export function turnOptions(): { value: number; label: string }[] {
  return Array.from({ length: MAX_CONCURRENT_TURNS_LIMIT }, (_, i) => {
    const value = i + 1
    const label = value === DEFAULT_MAX_CONCURRENT_TURNS ? `${value} (default)` : String(value)
    return { value, label }
  })
}

export type EngineAction = 'recheck' | 'install' | 'update' | 'login'

export type EngineView = {
  title: string
  detail?: string
  tone: 'success' | 'warning' | 'error' | 'neutral'
  actions: EngineAction[]
  isReady: boolean
}

/**
 * AC-49: Setup's engine card, ported from the old ReadinessScreen/ClaudePanel onto W1's `engine:*`:
 * ready → "Claude Code <version> is ready" (+ plan), not-installed → Install, outdated → Update
 * ("needs <minimum> or newer"), not-signed-in → Sign in, broken → the reason and Re-check. Every state
 * offers Re-check; `isReady` gates "Continue" on the readiness screen.
 */
export function engineView(status: EngineStatus | null): EngineView {
  const off = { isReady: false }
  if (!status)
    return { ...off, title: 'Checking Claude Code…', tone: 'neutral', actions: ['recheck'] }
  switch (status.state) {
    case 'ready':
      return {
        title: `Claude Code ${status.version} is ready`,
        ...(status.plan ? { detail: `Plan: ${status.plan}` } : {}),
        tone: 'success',
        actions: ['recheck'],
        isReady: true,
      }
    case 'not-installed':
      return {
        ...off,
        title: 'Claude Code is not installed',
        detail:
          'Motionwright uses the Claude Code CLI on your computer. It can install it for you.',
        tone: 'error',
        actions: ['install', 'recheck'],
      }
    case 'outdated':
      return {
        ...off,
        title: 'Update Claude Code',
        detail: `You have ${status.version}; Motionwright needs ${status.minimum} or newer.`,
        tone: 'warning',
        actions: ['update', 'recheck'],
      }
    case 'not-signed-in':
      return {
        ...off,
        title: 'Sign in to Claude',
        detail: 'Sign-in happens on Anthropic’s own page; Motionwright never sees your password.',
        tone: 'warning',
        actions: ['login', 'recheck'],
      }
    case 'broken':
      return {
        ...off,
        title: 'Claude Code stopped working',
        detail: `${status.reason} Reinstalling usually fixes it.`,
        tone: 'error',
        actions: ['install', 'recheck'],
      }
  }
}
