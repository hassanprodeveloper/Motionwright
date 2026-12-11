import type { SessionStatus } from '@shared/sessions'

export type DotVariant = 'success' | 'warning' | 'error' | 'accent' | 'neutral'
export type StatusView = { label: string; variant: DotVariant; isPulsing: boolean }

const VIEWS: Record<SessionStatus, StatusView> = {
  working: { label: 'Working', variant: 'accent', isPulsing: true },
  'needs-you': { label: 'Needs you', variant: 'warning', isPulsing: false },
  done: { label: 'Done', variant: 'success', isPulsing: false },
  failed: { label: 'Failed', variant: 'error', isPulsing: false },
  idle: { label: 'Idle', variant: 'neutral', isPulsing: false },
  paused: { label: 'Paused', variant: 'neutral', isPulsing: false },
}

/**
 * AC-32: one glyph set for sidebar rows and tabs (Orca model): working → "Working" accent pulsing,
 * needs-you → "Needs you" warning, done → "Done" success, failed → "Failed" error, idle → "Idle" neutral.
 */
export function statusView(status: SessionStatus): StatusView {
  return { ...VIEWS[status] }
}
