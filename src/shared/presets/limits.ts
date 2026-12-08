import type { DestinationPreset, LimitStatus } from './schema'

export type LimitWarning = {
  field: 'duration' | 'count' | 'bytes'
  level: 'info' | 'warn' | 'error'
  message: string
  status: LimitStatus
}

type Measured = { durationSec?: number; count?: number; bytes?: number }

const UNVERIFIED = 'app default, not confirmed by the platform'

type Range = NonNullable<DestinationPreset['duration']>

function checkRange(
  preset: DestinationPreset,
  field: 'duration' | 'count',
  range: Range,
  value: number,
  unit: string,
): LimitWarning[] {
  const { label } = preset
  const status = range.maxStatus
  const note = status === 'unverified' ? ` (${UNVERIFIED})` : ''
  if (value > range.max && status === 'documented')
    return [
      {
        field,
        level: 'error',
        status,
        message: `${label} allows at most ${range.max} ${unit}; this has ${value}.`,
      },
    ]
  if (value > range.appMax)
    return [
      {
        field,
        level: 'error',
        status,
        message: `Over the app limit of ${range.appMax} ${unit} for ${label}; this has ${value}${note}.`,
      },
    ]
  if (value < range.min)
    return [
      {
        field,
        level: 'warn',
        status,
        message: `Shorter than the ${range.min} ${unit} ${label} needs; this has ${value}${note}.`,
      },
    ]
  return []
}

/** Warnings for a measurement against a preset (spec 013). Code decides; the agent only hears the result. */
export function checkLimits(preset: DestinationPreset, m: Measured): LimitWarning[] {
  const out: LimitWarning[] = []
  if (m.durationSec !== undefined && preset.duration)
    out.push(...checkRange(preset, 'duration', preset.duration, m.durationSec, 'seconds'))
  if (m.count !== undefined && preset.count)
    out.push(...checkRange(preset, 'count', preset.count, m.count, 'slides or pages'))
  if (m.bytes !== undefined && preset.maxBytes !== undefined && m.bytes > preset.maxBytes)
    out.push({
      field: 'bytes',
      level: 'error',
      status: 'documented',
      message: `${preset.label} allows files up to ${Math.round(preset.maxBytes / 1_000_000)} MB; this is ${Math.round(m.bytes / 1_000_000)} MB.`,
    })
  return out
}
