import { clampChroma, converter, formatHex } from 'culori'
import { MIN_CONTRAST } from '@shared/brand-palette'
import type { PaletteOption } from '@shared/brand-palette'
import { contrastRatio } from '../contrast'
import type { Proposal } from './types'

/** Accent on background: the WCAG minimum for a user interface part. */
export const ACCENT_MIN = 3
/** Asked for a little above the minimum, so rounding to hex never lands below it. */
const TEXT_TARGET = 10
const ACCENT_TARGET = 3.6
/** The neutrals keep only a whisper of the tint, so a green kit has a slightly green white, not a green page. */
const NEUTRAL_CHROMA = 0.02

export type Fit = {
  colors: Record<PaletteOption['swatches'][number]['role'], string>
  badges: PaletteOption['badges']
}

const toOklch = converter('oklch')

const hexAt = (l: number, c: number, h: number): string =>
  formatHex(clampChroma({ mode: 'oklch', l, c, h }, 'oklch')) ?? '#000000'

/**
 * Moves the lightness of a colour away from the background, in steps, until it reaches the contrast target;
 * hue and chroma stay. Measured with our own contrast (contrast.ts). Undefined when no lightness reaches it.
 * (Adobe Leonardo was planned for this, but its dependency tree includes an AGPL package, which ADR 0005 forbids.)
 */
export function pullToContrast(
  hex: string,
  background: string,
  target: number,
): string | undefined {
  const c = toOklch(hex)
  const bg = toOklch(background)
  if (!c || !bg) return undefined
  const direction = bg.l > 0.5 ? -1 : 1
  for (let l = c.l; l >= 0 && l <= 1; l += direction * 0.01) {
    const candidate = hexAt(l, c.c, c.h ?? 0)
    if (contrastRatio(candidate, background) >= target) return candidate
  }
  return undefined
}

/**
 * Makes the background and the text of a proposal, and checks the accent. The text and a generated accent are
 * pulled to a target contrast; a colour the user gave stays exactly as given. A palette that still cannot be read
 * is dropped (undefined), never shown.
 */
export function fitPalette(p: Proposal): Fit | undefined {
  const isDark = p.appearance === 'dark'
  const tint = toOklch(p.tint)
  if (!tint) return undefined
  const hue = tint.h ?? 0
  const chroma = Math.min(tint.c, NEUTRAL_CHROMA)
  const background = hexAt(isDark ? 0.16 : 0.98, chroma, hue)
  const text = pullToContrast(hexAt(isDark ? 0.8 : 0.35, chroma, hue), background, TEXT_TARGET)
  if (!text) return undefined
  const isReadable = contrastRatio(p.accent, background) >= ACCENT_MIN
  const accent =
    isReadable || p.keep.includes('accent')
      ? p.accent
      : pullToContrast(p.accent, background, ACCENT_TARGET)
  if (!accent) return undefined
  const textRatio = contrastRatio(text, background)
  const accentRatio = contrastRatio(accent, background)
  if (textRatio < MIN_CONTRAST || accentRatio < ACCENT_MIN) return undefined
  return {
    colors: { primary: p.primary, secondary: p.secondary, accent, background, text },
    badges: [
      { label: 'Text on background', ratio: Math.round(textRatio * 10) / 10, pass: true },
      { label: 'Accent on background', ratio: Math.round(accentRatio * 10) / 10, pass: true },
    ],
  }
}
