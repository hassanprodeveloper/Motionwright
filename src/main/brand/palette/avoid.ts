import { colourOf } from '../colour-parse'

/** Colour names a user says when they dislike a colour; the CSS keywords cover the rest (colour-parse.ts). */
const EXTRA: Record<string, string> = {
  beige: '#f5f5dc',
  brown: '#8b4513',
  burgundy: '#800020',
  cream: '#fffdd0',
  lavender: '#b57edc',
  lilac: '#c8a2c8',
  mint: '#3eb489',
  mustard: '#e1ad01',
  neon: '#39ff14',
  peach: '#ffb07c',
  rose: '#ff007f',
  sky: '#87ceeb',
  tan: '#d2b48c',
}

export type AvoidResult = { ok: true; hexes: string[] } | { ok: false; error: string }

/** The colours to avoid (names or hex from the user) as hex. A name it cannot read is named in the error. */
export function resolveAvoid(list: readonly string[] | undefined): AvoidResult {
  const hexes: string[] = []
  for (const raw of list ?? []) {
    const key = raw.trim().toLowerCase()
    const hex = EXTRA[key] ?? colourOf(key)
    if (!hex)
      return {
        ok: false,
        error: `I cannot read "${raw}" as a colour to avoid. Use a colour name such as red, brown or teal, or a hex code the user gave.`,
      }
    hexes.push(hex)
  }
  return { ok: true, hexes }
}
