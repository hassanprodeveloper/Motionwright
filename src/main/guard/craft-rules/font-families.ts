import type { CraftRule } from './types'

const MAX_FAMILIES = 2

/** The first (primary) family of a font-family list or of a `font` shorthand, lower case. */
function primary(value: string, shorthand: boolean): string | undefined {
  const list = shorthand ? value.replace(/^.*?\d*\.?\d+(?:px|rem|em|%)(?:\/\S+)?\s+/, '') : value
  const first = list
    .split(',')[0]
    ?.trim()
    .replace(/^["']|["']$/g, '')
  return first ? first.toLowerCase() : undefined
}

export const fontFamilies: CraftRule = ({ rules, file }) => {
  const used = new Set<string>()
  for (const r of rules) {
    const family = r.decls['font-family']
    const font = r.decls['font']
    const p = family ? primary(family, false) : font ? primary(font, true) : undefined
    if (p && p !== 'inherit') used.add(p)
  }
  if (used.size <= MAX_FAMILIES) return []
  return [
    {
      code: 'craft_font_families',
      severity: 'warning',
      message: `${used.size} font families are used (${[...used].join(', ')}); more than ${MAX_FAMILIES} looks messy.`,
      fixHint: `Use at most ${MAX_FAMILIES} font families. Use weight and size for hierarchy.`,
      file,
    },
  ]
}
