import { formatHex } from 'culori'
import { Poline } from 'poline'
import { generateColorRamp } from 'rampensau'
import type { MOODS } from '@shared/brand-session'

export type Mood = (typeof MOODS)[number]
type Easing = (x: number) => number

const EASINGS = {
  linear: (x) => x,
  in: (x) => x * x,
  out: (x) => 1 - (1 - x) * (1 - x),
  sine: (x) => 0.5 - Math.cos(x * Math.PI) / 2,
} satisfies Record<string, Easing>

/**
 * What a mood word means in numbers. All fixed, so the same mood and seed always give the same colours.
 * Hues are HSL degrees; `hues` is where the ramps start (a range, three starts are spread over it),
 * `cycles` is how far a ramp turns round the wheel, `sat` and `light` are the ranges of the ramp.
 */
type MoodSpec = {
  hues: readonly [number, number]
  cycles: number
  sat: readonly [number, number]
  light: readonly [number, number]
  ease: keyof typeof EASINGS
  why: string
}

export const MOOD_SPECS: Record<Mood, MoodSpec> = {
  playful: {
    hues: [290, 350],
    cycles: 0.3,
    sat: [0.7, 0.95],
    light: [0.45, 0.7],
    ease: 'out',
    why: 'bright, wide-ranging hues',
  },
  calm: {
    hues: [175, 215],
    cycles: 0.08,
    sat: [0.25, 0.5],
    light: [0.4, 0.7],
    ease: 'sine',
    why: 'soft blue-greens, low saturation',
  },
  bold: {
    hues: [345, 25],
    cycles: 0.15,
    sat: [0.75, 0.95],
    light: [0.3, 0.55],
    ease: 'in',
    why: 'saturated reds with deep tones',
  },
  premium: {
    hues: [250, 290],
    cycles: 0.1,
    sat: [0.2, 0.5],
    light: [0.2, 0.5],
    ease: 'in',
    why: 'deep, restrained violets and navy',
  },
  warm: {
    hues: [10, 45],
    cycles: 0.1,
    sat: [0.6, 0.85],
    light: [0.45, 0.65],
    ease: 'linear',
    why: 'oranges and ambers',
  },
  cool: {
    hues: [200, 240],
    cycles: 0.1,
    sat: [0.5, 0.8],
    light: [0.4, 0.6],
    ease: 'linear',
    why: 'blues and teals',
  },
  energetic: {
    hues: [15, 60],
    cycles: 0.35,
    sat: [0.85, 1],
    light: [0.5, 0.62],
    ease: 'out',
    why: 'hot, high-saturation hues',
  },
}

export type MoodColours = { primary: string; secondary: string; accent: string }

const hex = (h: number, s: number, l: number): string =>
  formatHex({ mode: 'hsl', h: ((h % 360) + 360) % 360, s, l }) ?? '#000000'

/**
 * Three colour sets for a mood (index 0 to 2). rampensau (MIT) makes a five-colour ramp along the mood's hue,
 * saturation, lightness and easing; poline (MIT) blends from the middle of the ramp to an accent anchor, so the
 * accent sits on a smooth path between them. A given hue (the user's colour) replaces the start of the range.
 */
export function moodColours(mood: Mood, index: number, startHue?: number): MoodColours {
  const spec = MOOD_SPECS[mood]
  const [from, to] = spec.hues
  const span = (to - from + 360) % 360 || 360
  const hStart = startHue ?? from + (span * index) / 2
  const ease = EASINGS[spec.ease]
  const ramp = generateColorRamp({
    total: 5,
    hStart,
    hCycles: spec.cycles * (1 + index * 0.5),
    sRange: [spec.sat[0], spec.sat[1]],
    lRange: [spec.light[0], spec.light[1]],
    sEasing: ease,
    lEasing: ease,
    transformFn: (hsl) => hex(hsl[0], hsl[1], hsl[2]),
  })
  const hs = (spec.sat[0] + spec.sat[1]) / 2
  const hl = (spec.light[0] + spec.light[1]) / 2
  const path = new Poline({
    anchorColors: [
      [hStart, hs, hl],
      [hStart + 150 + index * 20, spec.sat[1], spec.light[1]],
    ],
    numPoints: 3,
  }).colors
  const [h, s, l] = path[path.length - 2] ?? path[0] ?? [hStart, hs, hl]
  return { primary: ramp[1]!, secondary: ramp[3]!, accent: hex(h, s, l) }
}
