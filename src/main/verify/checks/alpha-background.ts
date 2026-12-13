import { parseHTML } from 'linkedom'
import type { VerifyFinding } from '@shared/verify'

const PAGE_RULE = /(?:^|[}\s,])(html|body|:root)\s*(?:,\s*(?:html|body|:root)\s*)*\{([^}]*)\}/g
const BACKGROUND = /(?:^|;)\s*background(?:-color|-image)?\s*:\s*([^;}]+)/gi
const CLEAR =
  /^(none|transparent|initial|unset|inherit|rgba\((?:[^,)]*,){3}\s*0(?:\.0*)?\s*\)|rgba?\([^)]*\/\s*0(?:\.0*)?%?\s*\))$/i

const isSolid = (decls: string): boolean =>
  [...decls.matchAll(BACKGROUND)].some((m) => !CLEAR.test(m[1]!.replace(/!important/i, '').trim()))

/**
 * A transparent render (video_render alpha: true) must leave html, body and :root without a background, or
 * the whole frame is opaque and the overlay is useless. Static check on index.html (inline `<style>` and
 * style attributes of html, body and the composition root).
 */
export function checkAlphaBackground(html: string): VerifyFinding[] {
  const { document } = parseHTML(html)
  const css = [...document.querySelectorAll('style')].map((s) => s.textContent ?? '').join('\n')
  const inline = [
    document.documentElement,
    document.body,
    document.querySelector('[data-composition-id]'),
  ]
    .map((e) => e?.getAttribute('style') ?? '')
    .join(';')
  const solidRule = [...css.matchAll(PAGE_RULE)].some((m) => isSolid(m[2]!))
  if (!solidRule && !isSolid(inline)) return []
  return [
    {
      code: 'alpha-background',
      severity: 'error',
      message:
        'This is a transparent render but html, body or the root has a background, so nothing is see-through.',
      fix: 'Remove the background from html, body and the root (or set it to transparent); colour only the lower third or overlay elements.',
    },
  ]
}
