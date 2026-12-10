import type { SessionStatus } from '@shared/sessions'
import { notImplemented } from './not-implemented'

export type DotVariant = 'success' | 'warning' | 'error' | 'accent' | 'neutral'
export type StatusView = { label: string; variant: DotVariant; isPulsing: boolean }

/**
 * AC-32: one glyph set for sidebar rows and tabs (Orca model): working → "Working" accent pulsing,
 * needs-you → "Needs you" warning, done → "Done" success, failed → "Failed" error, idle → "Idle" neutral.
 */
export function statusView(status: SessionStatus): StatusView {
  return notImplemented(`statusView(${status})`)
}
