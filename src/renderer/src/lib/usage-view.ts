import type { ClaudeStatus, ClaudeUsage } from '@shared/claude'
import { readinessView } from './readiness-view'

export type LimitView = {
  label: string
  percent: number
  resets: string
  /** The same time in the short form of the bar. */
  short: string
  level: 'ok' | 'high'
}

export type StatusBarView = {
  label: string
  badge: 'success' | 'warning' | 'error' | 'neutral'
  plan: string | null
  limits: LimitView[]
  /** Shown instead of limits when the CLI has not reported any yet. */
  limitsNote: string | null
}

const WINDOW_LABELS = { five_hour: '5-hour', seven_day: '7-day' } as const
const HIGH = 0.8

/** Time until a unix-seconds instant, as short text. */
export function formatReset(resetsAtSec: number, nowMs: number): string {
  const minutes = Math.floor((resetsAtSec * 1000 - nowMs) / 60_000)
  if (minutes < 0) return 'now'
  if (minutes < 1) return 'under 1 min'
  if (minutes < 60) return `${String(minutes)} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${String(hours)} h ${String(minutes % 60)} min`
  return `${String(Math.floor(hours / 24))} d ${String(hours % 24)} h`
}

/** Compact time until a unix-seconds instant for the bar: "2h 52m", "4d 4h", "45m". */
export function formatResetShort(resetsAtSec: number, nowMs: number): string {
  const minutes = Math.floor((resetsAtSec * 1000 - nowMs) / 60_000)
  if (minutes < 1) return minutes < 0 ? 'now' : '<1m'
  if (minutes < 60) return `${String(minutes)}m`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${String(hours)}h ${String(minutes % 60)}m`
  return `${String(Math.floor(hours / 24))}d ${String(hours % 24)}h`
}

export function statusBarView(
  status: ClaudeStatus | null,
  usage: ClaudeUsage | null,
  nowMs: number,
): StatusBarView {
  if (!status)
    return { label: 'Checking Claude…', badge: 'neutral', plan: null, limits: [], limitsNote: null }
  const view = readinessView(status.state)
  const isUsable = status.state === 'ready'
  const plan = 'plan' in status && status.plan ? status.plan : null
  const limits: LimitView[] = isUsable
    ? (usage?.windows ?? []).map((w) => ({
        label: WINDOW_LABELS[w.id],
        percent: Math.round(w.utilization * 100),
        resets: formatReset(w.resetsAt, nowMs),
        short: formatResetShort(w.resetsAt, nowMs),
        level: w.utilization >= HIGH ? 'high' : 'ok',
      }))
    : []
  return {
    label: view.label,
    badge: view.badge,
    plan: isUsable ? plan : null,
    limits,
    limitsNote:
      isUsable && limits.length === 0 ? 'Limits not available until your first chat message' : null,
  }
}
