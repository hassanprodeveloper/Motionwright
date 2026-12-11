import { MAX_SWATCHES } from '@shared/brand-palette'
import type { Swatch } from '@shared/brand-palette'
import { relativeLuminance, rgbOf } from './contrast'

/** Colours closer than this (distance in RGB, 0 to 441) count as the same colour. */
const SAME = 40

const distance = (a: string, b: string): number => {
  const [p, q] = [rgbOf(a), rgbOf(b)]
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
}

export const isNeutral = (hex: string): boolean => {
  const [r, g, b] = rgbOf(hex)
  return r === g && g === b
}

const saturation = (hex: string): number => {
  const [r, g, b] = rgbOf(hex).map((c) => c / 255) as [number, number, number]
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const light = (max + min) / 2
  return max === min ? 0 : (max - min) / (1 - Math.abs(2 * light - 1))
}

export function roleHint(hex: string): Swatch['role'] {
  const l = relativeLuminance(hex)
  if (l > 0.8) return 'light'
  if (l < 0.05) return 'dark'
  return saturation(hex) > 0.5 ? 'vivid' : 'muted'
}

type Raw = { hex: string; population: number }

/** Keeps the larger colour of any near-duplicates; input order does not matter. */
export function dedupeSwatches(raw: readonly Raw[]): Raw[] {
  const kept: Raw[] = []
  for (const c of [...raw].sort((a, b) => b.population - a.population))
    if (!kept.some((k) => distance(k.hex, c.hex) < SAME)) kept.push(c)
  return kept
}

/** At most six swatches with their share of the kept pixels, largest first. */
export function toSwatches(raw: readonly Raw[]): Swatch[] {
  const kept = dedupeSwatches(raw).slice(0, MAX_SWATCHES)
  const total = kept.reduce((n, c) => n + c.population, 0) || 1
  return kept.map((c) => ({
    hex: c.hex.toLowerCase() as Swatch['hex'],
    share: c.population / total,
    role: roleHint(c.hex),
  }))
}

/** `#abc` and `#aabbcc` written in a text, as lowercase six-digit hex. Not part of a longer word or number. */
export function hexesIn(text: string): string[] {
  const out: string[] = []
  for (const m of text.matchAll(/(?<![\w#])#([0-9a-f]{6}|[0-9a-f]{3})(?![\w])/gi)) {
    const d = (m[1] ?? '').toLowerCase()
    out.push(`#${d.length === 3 ? [...d].map((c) => c + c).join('') : d}`)
  }
  return out
}

type AllowedInput = {
  swatches: readonly Swatch[]
  siteColours: readonly string[]
  themeColor?: string
  userTexts: readonly string[]
}

/** Every colour the agent may propose, besides white, black and greys (ADR 0001: code decides). */
export function allowedSet(i: AllowedInput): Set<string> {
  const set = new Set<string>()
  for (const s of i.swatches) set.add(s.hex.toLowerCase())
  for (const c of i.siteColours) set.add(c.toLowerCase())
  if (i.themeColor) set.add(i.themeColor.toLowerCase())
  for (const t of i.userTexts) for (const h of hexesIn(t)) set.add(h)
  return set
}

export const isAllowed = (hex: string, set: ReadonlySet<string>): boolean =>
  isNeutral(hex) || set.has(hex.toLowerCase())
