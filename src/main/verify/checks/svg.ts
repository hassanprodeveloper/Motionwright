import { DOMParser } from 'linkedom'
import type { VerifyFinding } from '@shared/verify'
import { parseDecls } from '../css'
import { colorsIn } from '../styles'
import { unsafeIn } from './svg-unsafe'
import type { SvgNode as Node } from './svg-unsafe'

export const MAX_LOGO_COLORS = 4

const weak = (
  severity: VerifyFinding['severity'],
  message: string,
  fix: string,
  where: string,
): VerifyFinding => ({ code: 'svg-structure', severity, message, fix, where })

function strokeWidths(el: Node): number[] {
  const attrs = Array.from(el.attributes)
  const style = attrs.find((a) => a.name === 'style')
  const values = [
    attrs.find((a) => a.name === 'stroke-width')?.value,
    style ? parseDecls(style.value)['stroke-width'] : undefined,
  ]
  return values.flatMap((v) => (v && Number.isFinite(parseFloat(v)) ? [parseFloat(v)] : []))
}

/**
 * Logo SVG checks:
 * - `svg-unsafe` (error): <script>, on* handlers, <foreignObject>, external href/xlink:href, <image>;
 * - `svg-structure` (error): no <svg> root or no viewBox; (warning): non-square viewBox,
 *   more than MAX_LOGO_COLORS colours, <text> (fonts are not embedded; convert to paths),
 *   strokes thinner than 1% of the viewBox (vanish at 16 px).
 */
export function checkSvg(svg: string, file: string): VerifyFinding[] {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml')
  const root = doc.documentElement as unknown as
    (Node & { getAttribute: (n: string) => string | null }) | null
  if (!root || root.tagName.toLowerCase() !== 'svg') {
    return [
      weak(
        'error',
        'The file has no <svg> root element.',
        'Write one <svg> element with a viewBox.',
        file,
      ),
    ]
  }
  const all = [root, ...(Array.from(doc.querySelectorAll('*')) as unknown as Node[])].filter(
    (el, i, list) => list.indexOf(el) === i,
  )
  const out = all.flatMap((el) => unsafeIn(el, file))
  const box = (root.getAttribute('viewBox') ?? '')
    .trim()
    .split(/[\s,]+/)
    .map(Number)
  if (box.length !== 4 || box.some((n) => !Number.isFinite(n)) || box[2]! <= 0 || box[3]! <= 0) {
    return [
      ...out,
      weak('error', 'The <svg> has no valid viewBox.', 'Add viewBox="0 0 512 512" (square).', file),
    ]
  }
  const [, , w, h] = box as [number, number, number, number]
  if (w !== h)
    out.push(
      weak(
        'warning',
        `The viewBox is ${w}×${h}, not square.`,
        'Use a square viewBox so the mark fits icons and avatars.',
        file,
      ),
    )
  const colors = colorsIn({ file, text: svg })
  if (colors.length > MAX_LOGO_COLORS) {
    out.push(
      weak(
        'warning',
        `The logo uses ${colors.length} colours (at most ${MAX_LOGO_COLORS}).`,
        'Reduce to the brand colours; flat marks reproduce better.',
        file,
      ),
    )
  }
  if (all.some((el) => el.tagName.toLowerCase() === 'text')) {
    out.push(
      weak(
        'warning',
        'The logo uses live <text>; fonts are not embedded.',
        'Convert the lettering to paths.',
        file,
      ),
    )
  }
  const min = Math.max(w, h) * 0.01
  if (all.some((el) => strokeWidths(el).some((s) => s > 0 && s < min))) {
    out.push(
      weak(
        'warning',
        `A stroke is thinner than 1% of the viewBox (${min}); it vanishes at 16 px.`,
        'Thicken the stroke or use a filled shape.',
        file,
      ),
    )
  }
  return out
}
