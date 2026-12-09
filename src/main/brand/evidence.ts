import type { BrandBasicsValues } from '@shared/agent-tools'
import type { SiteCues } from '@shared/brand-session'
import { hexesIn, isNeutral } from '../brand-session/swatches'

export type Evidence = { userTexts: readonly string[]; site: SiteCues | null }

const has = (texts: readonly string[], word: string): boolean =>
  texts.some((t) => t.toLowerCase().includes(word.toLowerCase()))

/**
 * What in brand basics has no evidence (spec 024, ADR 0001): a colour must be a grey, white or black, one the
 * user wrote, or one the site read returned; a font must be named by the user or the site. Code decides, not the model.
 */
export function unsupported(v: BrandBasicsValues, e: Evidence): string[] {
  const allowed = new Set([
    ...(e.site?.colours.map((c) => c.hex.toLowerCase()) ?? []),
    ...(e.site?.themeColor ? [e.site.themeColor.toLowerCase()] : []),
    ...e.userTexts.flatMap(hexesIn),
  ])
  const bad: string[] = []
  for (const k of ['primary', 'accent'] as const) {
    const hex = v[k]
    if (hex && !isNeutral(hex) && !allowed.has(hex.toLowerCase())) bad.push(`${k} colour ${hex}`)
  }
  const fonts = e.site?.fonts.map((f) => f.family) ?? []
  for (const k of ['headingFont', 'bodyFont'] as const) {
    const f = v[k]
    if (f && !has(e.userTexts, f) && !fonts.some((x) => x.toLowerCase() === f.toLowerCase()))
      bad.push(`${k === 'headingFont' ? 'heading' : 'body'} font ${f}`)
  }
  return bad
}

export const refusal = (bad: readonly string[], e: Evidence): string =>
  `Not given by the user or read from a site: ${bad.join(', ')}. Never invent values. Allowed colours: ${
    [
      ...new Set([...(e.site?.colours.map((c) => c.hex) ?? []), ...e.userTexts.flatMap(hexesIn)]),
    ].join(', ') || 'none yet'
  }, plus white, black or a grey. Allowed fonts: ${
    [...(e.site?.fonts.map((f) => f.family) ?? [])].join(', ') || 'only ones the user named'
  }. Leave an unknown field out.`
