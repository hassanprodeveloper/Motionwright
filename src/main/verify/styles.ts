import { parseColor, toHex } from './color'
import { attributesOf, rulesOf } from './css'

/** A source file the brand check reads: HTML (style blocks and attributes), CSS or SVG. */
export type SourceFile = { file: string; text: string }

const COLOR_ATTRS = ['fill', 'stroke', 'stop-color', 'color', 'flood-color', 'lighting-color']
const LITERAL = /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|rgba?\([^)]*\)/g
const isMarkup = (file: string): boolean => !file.toLowerCase().endsWith('.css')

const literalColors = (value: string): string[] =>
  [...value.matchAll(LITERAL)].flatMap((m) => {
    const c = parseColor(m[0])
    return c ? [toHex(c)] : []
  })

/**
 * Every literal colour a source uses, lower-case `#rrggbb`, deduplicated: CSS declarations (color,
 * background, border, fill, stroke, box-shadow, gradients' stops), inline styles and SVG fill/stroke/
 * stop-color attributes. `currentColor`, `none`, `transparent`, `inherit` and var() are ignored.
 */
export function colorsIn(source: SourceFile): { hex: string; where: string }[] {
  const found = new Map<string, string>()
  const add = (hex: string, where: string): void => {
    if (!found.has(hex)) found.set(hex, where.slice(0, 120))
  }
  for (const r of rulesOf(source.file, source.text)) {
    for (const v of Object.values(r.decls))
      for (const hex of literalColors(v)) add(hex, `${source.file} ${r.selector}`)
  }
  if (isMarkup(source.file)) {
    for (const a of attributesOf(source.text, COLOR_ATTRS)) {
      for (const hex of literalColors(a.value)) add(hex, `${source.file} [${a.name}]`)
    }
  }
  return [...found].map(([hex, where]) => ({ hex, where }))
}

/** The first family of a font-family list or of a `font` shorthand, lower case. */
function primary(value: string, shorthand: boolean): string | undefined {
  const list = shorthand ? value.replace(/^.*?\d*\.?\d+(?:px|rem|em|pt|%)(?:\/\S+)?\s+/, '') : value
  const first = list
    .split(',')[0]
    ?.trim()
    .replace(/^["']|["']$/g, '')
  return first ? first.toLowerCase() : undefined
}

/** The primary family of every font-family / font declaration and SVG font-family attribute, lower case. */
export function fontFamiliesIn(source: SourceFile): { family: string; where: string }[] {
  const out: { family: string; where: string }[] = []
  for (const r of rulesOf(source.file, source.text)) {
    const family = r.decls['font-family']
    const font = r.decls['font']
    const p = family ? primary(family, false) : font ? primary(font, true) : undefined
    if (p && !/^(inherit|initial|unset|var\()/.test(p))
      out.push({ family: p, where: `${source.file} ${r.selector}`.slice(0, 120) })
  }
  if (isMarkup(source.file)) {
    for (const a of attributesOf(source.text, ['font-family'])) {
      const p = primary(a.value, false)
      if (p) out.push({ family: p, where: `${source.file} [font-family]` })
    }
  }
  return out
}
