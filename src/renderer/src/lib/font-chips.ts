import type { BrandDraft, Candidate } from '@shared/brand-session'
import type { FontCategory } from '@shared/brand-font'
import { fontFaceCss } from './brand-view'

export type FontChip = {
  id: string
  family: string
  category: FontCategory
  /** The roles of the draft this file fills. */
  roles: ('heading' | 'body')[]
  url: string
}

/** The logo grid shows logos only; added fonts have their own chips. */
export const logoCandidates = (candidates: readonly Candidate[]): Candidate[] =>
  candidates.filter((c) => c.kind !== 'font')

export function fontChips(candidates: readonly Candidate[], draft: BrandDraft): FontChip[] {
  return candidates.flatMap((c) =>
    c.kind === 'font' && c.font
      ? [
          {
            id: c.id,
            family: c.font.family,
            category: c.font.category,
            roles: (['heading', 'body'] as const).filter(
              (r) => draft.fonts[r]?.toLowerCase() === c.font?.family.toLowerCase(),
            ),
            url: c.previewUrl,
          },
        ]
      : [],
  )
}

/** @font-face rules for every added font (preview only): the chip sample and the kit preview use the real file. */
export const draftFontCss = (candidates: readonly Candidate[]): string =>
  candidates
    .flatMap((c) => (c.kind === 'font' && c.font ? [fontFaceCss(c.font.family, c.previewUrl)] : []))
    .join('\n')
