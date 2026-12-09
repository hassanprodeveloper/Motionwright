import { generate, parse, walk } from 'css-tree'
import { MAX_SITE_COLOURS, MAX_SITE_FONTS } from '@shared/brand-session'
import type { SiteCues } from '@shared/brand-session'
import { coloursIn } from './colour-parse'
import { isNeutral } from './swatches'

const GENERIC = new Set([
  'serif',
  'sans-serif',
  'monospace',
  'cursive',
  'fantasy',
  'system-ui',
  'emoji',
  'math',
  'fangsong',
  'ui-serif',
  'ui-sans-serif',
  'ui-monospace',
  'ui-rounded',
  'inherit',
  'initial',
  'unset',
  'revert',
  '-apple-system',
  'blinkmacsystemfont',
  'arial',
  'helvetica',
  'times',
  'times new roman',
  'courier new',
])
const ICON_FONT = /icon|awesome|glyph|symbol|dingbat/i
const COLOUR_PROPS = /^(--.+|color|background|background-color|border-color|border|fill)$/

/** Family names of one `font-family` value, without generics, icon fonts and var() references. */
function families(value: string): string[] {
  return value
    .split(',')
    .map((p) =>
      p
        .trim()
        .replace(/^["']|["']$/g, '')
        .trim(),
    )
    .filter(
      (f) =>
        f &&
        !f.includes('(') &&
        !f.startsWith('--') &&
        !GENERIC.has(f.toLowerCase()) &&
        !ICON_FONT.test(f),
    )
}

function bump(map: Map<string, number>, key: string): void {
  map.set(key, (map.get(key) ?? 0) + 1)
}

/**
 * Fonts and colours from stylesheet text, read with css-tree 3.2.1 (not regular expressions). Broken CSS is
 * tolerated by the parser. Neutrals are left out: they are always allowed and would swamp the counts.
 */
export function cssCues(sheets: readonly string[]): Pick<SiteCues, 'fonts' | 'colours'> {
  const fonts = new Map<string, number>()
  const colours = new Map<string, number>()
  for (const sheet of sheets) {
    try {
      walk(parse(sheet, { parseValue: false, parseCustomProperty: false }), {
        visit: 'Declaration',
        enter: (node) => {
          const value = generate(node.value)
          if (node.property === 'font-family') for (const f of families(value)) bump(fonts, f)
          else if (COLOUR_PROPS.test(node.property))
            for (const c of coloursIn(value)) if (!isNeutral(c)) bump(colours, c)
        },
      })
    } catch {
      // A sheet css-tree cannot read at all adds nothing.
    }
  }
  const top = <T>(m: Map<string, number>, n: number, f: (k: string, c: number) => T): T[] =>
    [...m]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, n)
      .map(([k, c]) => f(k, c))
  return {
    fonts: top(fonts, MAX_SITE_FONTS, (family, count) => ({
      family,
      source: 'css' as const,
      count,
    })),
    colours: top(colours, MAX_SITE_COLOURS, (hex, count) => ({ hex: hex as `#${string}`, count })),
  }
}
