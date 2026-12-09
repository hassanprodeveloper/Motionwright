import { insetText } from '@shared/presets/text'
import type { DestinationPreset, LimitStatus, SafeArea } from '@shared/presets/schema'

const APP_DEFAULT = 'app default, not confirmed by the platform'

/** Size, length and deliverable of a destination, one short line each. Same facts as the agent's context. */
export function summaryLines(p: DestinationPreset): string[] {
  const range = p.duration ?? p.count
  const unit = p.duration ? 'seconds' : p.kind === 'slider' ? 'slides' : 'pages'
  const note = range?.maxStatus === 'unverified' ? ` (${APP_DEFAULT})` : ''
  return [
    `${p.canvas.width}x${p.canvas.height} (${p.ratio})`,
    ...(range ? [`Up to ${range.appMax} ${unit}${note}`] : []),
    p.formats.deliverable,
  ]
}

export type LimitRow = {
  field: string
  value: string
  status: LimitStatus
  badge: 'Documented' | 'App default'
  source: string | null
}

/** Platform facts with their status, so an app default is never shown as a platform rule. */
export function limitRows(p: DestinationPreset): LimitRow[] {
  return p.limits.map((l) => ({
    field: l.field,
    value: l.value,
    status: l.status,
    badge: l.status === 'documented' ? 'Documented' : 'App default',
    source: l.source,
  }))
}

const pct = (n: number): string => `${Math.round(n * 100)}%`

/** CSS insets of the safe-area rectangle inside the picture. */
export function overlayInsets(s: SafeArea): {
  top: string
  right: string
  bottom: string
  left: string
} {
  return { top: pct(s.top), right: pct(s.right), bottom: pct(s.bottom), left: pct(s.left) }
}

export const safeAreaCaption = (s: SafeArea): string =>
  `Safe area: ${insetText(s)}${s.status === 'unverified' ? ' (app default)' : ''}`
