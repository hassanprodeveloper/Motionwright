import type { BriefTypography } from '@shared/design-brief'

const slug = (s: string): string =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/** `primary #c2410c, soft tint #faf7f2` to tokens. Anything without a #rrggbb is skipped. */
export function colorsFromNote(text: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const part of text.split(',')) {
    const m = /^\s*([a-z][a-z0-9 -]{0,28}?)\s*(#[0-9a-f]{6})\s*$/i.exec(part)
    const key = slug(m?.[1] ?? '')
    if (m?.[2] && key) out[key] = m[2].toLowerCase()
  }
  return out
}

/** `heading Poppins, body Lora` to type roles (the first word is the role, the rest the family). */
export function fontsFromNote(text: string): Record<string, BriefTypography> {
  const out: Record<string, BriefTypography> = {}
  for (const part of text.split(',')) {
    const m = /^\s*([a-z][a-z0-9-]{0,29})\s+(\S.{0,58})$/i.exec(part)
    if (m?.[1] && m[2]) out[slug(m[1])] = { family: m[2].trim() }
  }
  return out
}
