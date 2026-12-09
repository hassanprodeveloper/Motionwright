import { z } from 'zod'
import { MAX_COLORS, MAX_TYPE_ROLES } from '@shared/design-brief'
import type { DesignBrief } from '@shared/design-brief'
import { cleanText } from '../research/sanitize'

/** Front matter tokens of a brief: lenient on input from other tools, strict on what is kept. */
const HEX = /^#[0-9a-f]{6}$/i
const slug = (s: string): string =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
export const asRecord = (v: unknown): Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {}
export const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined)

export function colorsOf(raw: unknown, notices: string[]): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [name, value] of Object.entries(asRecord(raw))) {
    const key = slug(name)
    if (
      typeof value !== 'string' ||
      !HEX.test(value) ||
      !key ||
      Object.keys(out).length >= MAX_COLORS
    )
      notices.push(
        `Colour "${name}" was left out (only #rrggbb colours are used, at most ${MAX_COLORS}).`,
      )
    else out[key] = value.toLowerCase()
  }
  return out
}

export function typographyOf(raw: unknown, notices: string[]): DesignBrief['typography'] {
  const out: DesignBrief['typography'] = {}
  for (const [name, value] of Object.entries(asRecord(raw))) {
    const t = asRecord(value)
    const family = str(t['fontFamily'])
    const key = slug(name)
    if (!family || !key || Object.keys(out).length >= MAX_TYPE_ROLES) {
      notices.push(`Font "${name}" was left out (a family is needed, at most ${MAX_TYPE_ROLES}).`)
      continue
    }
    const size = str(t['fontSize'])
    const weight = Number(t['fontWeight'])
    out[key] = {
      family: cleanText(family, 60),
      ...(size && /^\d{1,4}(px|em|rem)$/.test(size) ? { size } : {}),
      ...(Number.isInteger(weight) && weight >= 100 && weight <= 900 ? { weight } : {}),
    }
  }
  return out
}

export const motionOf = (raw: unknown): DesignBrief['motion'] => {
  const m = asRecord(raw)
  const pace = z.enum(['slow', 'medium', 'fast']).safeParse(m['pace'])
  const ms = z.number().int().min(0).max(10_000).safeParse(m['durationMs'])
  const easing = str(m['easing'])
  return {
    ...(pace.success ? { pace: pace.data } : {}),
    ...(ms.success ? { durationMs: ms.data } : {}),
    ...(easing ? { easing: cleanText(easing, 60) } : {}),
  }
}
