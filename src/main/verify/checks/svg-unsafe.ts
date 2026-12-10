import type { VerifyFinding } from '@shared/verify'

/** An element as the SVG checks read it (linkedom Element, structurally). */
export type SvgNode = { tagName: string; attributes: ArrayLike<{ name: string; value: string }> }

const TAGS: Record<string, [string, string]> = {
  script: ['The SVG contains a <script>.', 'Remove the script; logos are static shapes.'],
  foreignobject: ['The SVG contains a <foreignObject>.', 'Draw it with SVG shapes instead.'],
  image: ['The SVG embeds an <image>.', 'Draw the mark with paths instead of an embedded image.'],
}

const finding = (message: string, fix: string, where: string): VerifyFinding => ({
  code: 'svg-unsafe',
  severity: 'error',
  message,
  fix,
  where,
})

/** Unsafe content of one element: script, foreignObject, image, on* handlers, external href/xlink:href. */
export function unsafeIn(el: SvgNode, file: string): VerifyFinding[] {
  const out: VerifyFinding[] = []
  const tag = TAGS[el.tagName.toLowerCase()]
  if (tag) out.push(finding(tag[0], tag[1], file))
  for (const a of Array.from(el.attributes)) {
    const name = a.name.toLowerCase()
    if (name.startsWith('on')) {
      out.push(
        finding(`The SVG has an event handler (${name}).`, 'Remove every on* attribute.', file),
      )
    }
    if ((name === 'href' || name === 'xlink:href') && !a.value.trim().startsWith('#')) {
      const what = `The SVG links to an external resource (${a.value.slice(0, 60)}).`
      out.push(finding(what, 'Keep only #local references.', file))
    }
  }
  return out
}
