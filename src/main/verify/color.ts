import { notImplemented } from '../harness/not-implemented'

export type Rgb = [number, number, number]

/** A literal colour (#rgb, #rrggbb, rgb()/rgba(), `transparent` → undefined); undefined for var(), names, gradients. */
export function parseColor(value: string): Rgb | undefined {
  void value
  return notImplemented('parseColor')
}

/** WCAG 2.x contrast ratio, 1 to 21. */
export function contrastRatio(a: Rgb, b: Rgb): number {
  void a
  void b
  return notImplemented('contrastRatio')
}

/** Euclidean distance in RGB (0 to ~441); the palette check allows up to PALETTE_TOLERANCE. */
export function colorDistance(a: Rgb, b: Rgb): number {
  void a
  void b
  return notImplemented('colorDistance')
}

export const PALETTE_TOLERANCE = 12

export const toHex = (c: Rgb): string =>
  `#${c.map((n) => n.toString(16).padStart(2, '0')).join('')}`
