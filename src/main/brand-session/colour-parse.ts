/** The basic CSS colour keywords (CSS Color Level 4 named colours that brands commonly use). */
const NAMED: Record<string, string> = {
  aqua: '#00ffff',
  black: '#000000',
  blue: '#0000ff',
  coral: '#ff7f50',
  crimson: '#dc143c',
  cyan: '#00ffff',
  fuchsia: '#ff00ff',
  gold: '#ffd700',
  gray: '#808080',
  green: '#008000',
  grey: '#808080',
  indigo: '#4b0082',
  lime: '#00ff00',
  magenta: '#ff00ff',
  maroon: '#800000',
  navy: '#000080',
  olive: '#808000',
  orange: '#ffa500',
  pink: '#ffc0cb',
  purple: '#800080',
  red: '#ff0000',
  royalblue: '#4169e1',
  salmon: '#fa8072',
  silver: '#c0c0c0',
  teal: '#008080',
  tomato: '#ff6347',
  turquoise: '#40e0d0',
  violet: '#ee82ee',
  white: '#ffffff',
  yellow: '#ffff00',
}

const two = (n: number): string =>
  Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, '0')

/** One CSS colour value as `#rrggbb`, or undefined for anything else (var(), hsl, transparent, partial alpha). */
export function colourOf(value: string): string | undefined {
  const v = value.trim().toLowerCase()
  const hex = /^#([0-9a-f]{3,8})$/.exec(v)?.[1]
  if (hex) {
    if (hex.length === 3 || hex.length === 4) {
      const [r = '', g = '', b = '', a = 'f'] = hex
      return a === 'f' ? `#${r}${r}${g}${g}${b}${b}` : undefined
    }
    if (hex.length === 6) return `#${hex}`
    if (hex.length === 8) return hex.endsWith('ff') ? `#${hex.slice(0, 6)}` : undefined
    return undefined
  }
  const fn =
    /^rgba?\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*(?:[,/]\s*([\d.]+%?)\s*)?\)$/.exec(
      v,
    )
  if (fn) {
    const alpha = fn[4]
    if (alpha !== undefined && alpha !== '1' && alpha !== '100%') return undefined
    return `#${two(Number(fn[1]))}${two(Number(fn[2]))}${two(Number(fn[3]))}`
  }
  return NAMED[v]
}

/** Every colour written in a CSS value, in order. */
export function coloursIn(value: string): string[] {
  const out: string[] = []
  for (const m of value.matchAll(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|\b[a-z]+\b/gi)) {
    const c = colourOf(m[0])
    if (c) out.push(c)
  }
  return out
}
