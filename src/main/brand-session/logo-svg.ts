export type LogoCheck = { errors: string[]; warnings: string[] }

const SHAPE = /<(path|rect|circle|ellipse|polygon|polyline|line)\b/i
const KEEP = new Set(['none', 'currentcolor', 'transparent', 'inherit'])
/** `fill="…"`, `stroke='…'`, `stop-color=…` attributes and the same properties inside `style="…"`. */
const COLOUR_ATTR = /\b(?:fill|stroke|stop-color)\s*[=:]\s*["']?\s*([^"';>\s}]+)/gi

const norm = (hex: string): string =>
  hex.length === 4
    ? `#${[...hex.slice(1)].map((c) => c + c).join('')}`.toLowerCase()
    : hex.toLowerCase()

const isNeutral = (hex: string): boolean => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [
    number,
    number,
    number,
  ]
  return Math.max(r, g, b) - Math.min(r, g, b) <= 8
}

/** The colours a value names: hex, or a flag for something the logo rules refuse. */
function colourOf(raw: string): { hex?: string; bad?: string } | undefined {
  const v = raw.trim()
  const low = v.toLowerCase()
  if (KEEP.has(low) || low.startsWith('url(')) return undefined
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) return { hex: norm(v) }
  if (low === 'black') return { hex: '#000000' }
  if (low === 'white') return { hex: '#ffffff' }
  return { bad: v }
}

/**
 * Checks a logo SVG drawn by the model (spec 048). Errors must be fixed (unsafe, unusable or a colour the user
 * did not choose, ADR 0001); warnings are advice. Pure: no rendering, no files. Ported in small part from the
 * checks of kaankiziltug/logo-design-skill (MIT): live text, raster images, filters, colour count, thin strokes.
 */
export function checkLogoSvg(svg: string, allowed: readonly string[]): LogoCheck {
  const errors: string[] = []
  const warnings: string[] = []
  if (
    !/^\s*(<\?xml[^>]*\?>\s*)?(<!--[\s\S]*?-->\s*)*<svg\b/i.test(svg) ||
    !/<\/svg>\s*$/i.test(svg)
  )
    errors.push('It must be one complete <svg> … </svg> element and nothing else.')
  if (/<script|<foreignObject|\son\w+\s*=|javascript:|<!ENTITY|<!DOCTYPE/i.test(svg))
    errors.push('No script, event handler, foreignObject or DOCTYPE: plain shapes only.')
  if (/<image\b/i.test(svg))
    errors.push('No <image>: a logo is drawn with shapes, not a raster picture.')
  if (/<filter\b|\sfilter\s*[=:]/i.test(svg))
    errors.push('No filters (blur, shadow, glow): they do not survive export and small sizes.')
  if (
    /(?:xlink:)?href\s*=\s*["'](?!#)/i.test(svg) ||
    /url\(\s*["']?(?!#)/i.test(svg) ||
    /@import/i.test(svg)
  )
    errors.push('No external references: every href and url() must point to an id inside the file.')
  const open = /<svg\b[^>]*>/i.exec(svg)?.[0] ?? ''
  const box = /viewBox\s*=\s*["']\s*[\d.-]+[\s,]+[\d.-]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(open)
  if (!box) errors.push('The <svg> needs a viewBox (for example viewBox="0 0 512 512").')
  if (!SHAPE.test(svg))
    errors.push('Nothing is drawn: use path, rect, circle, ellipse, polygon, polyline or line.')

  const bad = new Set<string>()
  const hexes = new Set<string>()
  for (const m of svg.matchAll(COLOUR_ATTR)) {
    const c = colourOf(m[1] ?? '')
    if (c?.bad) bad.add(c.bad)
    if (c?.hex) hexes.add(c.hex)
  }
  const ok = new Set(allowed.map(norm))
  const outside = [...hexes].filter((h) => !isNeutral(h) && !ok.has(h))
  if (bad.size || outside.length)
    errors.push(
      `Colours must be hex values from the draft palette, black, white or grey. Not allowed: ${[...bad, ...outside].join(', ')}. Allowed palette: ${[...ok].join(', ') || 'none yet (only black, white and grey)'}.`,
    )
  if ([...hexes].filter((h) => !isNeutral(h)).length > 3)
    warnings.push('More than 3 colours: a logo should work with one or two.')
  if (/<text\b/i.test(svg))
    warnings.push('Live <text> depends on installed fonts: draw the lettering as paths.')
  if (/<(linear|radial)Gradient\b/i.test(svg))
    warnings.push('Gradients vanish in one-colour use: prefer flat colours.')
  const width = Number(box?.[1] ?? 0)
  if (width > 0)
    for (const m of svg.matchAll(/stroke-width\s*[=:]\s*["']?([\d.]+)/gi)) {
      if ((Number(m[1]) / width) * 16 < 0.75) {
        warnings.push(
          'A line is too thin: it will vanish at 16 px. Thicken it to at least 1/20 of the width.',
        )
        break
      }
    }
  return { errors, warnings }
}

/** The colours a logo may use: the draft's five, as lowercase hex. */
export const paletteOfDraft = (colors: Partial<Record<string, string | undefined>>): string[] =>
  Object.values(colors).filter((v): v is string => typeof v === 'string')
