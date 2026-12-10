import { create } from 'fontkit'
import type { FontCategory, FontInfo } from '@shared/brand-font'

type Flags = { fixedPitch?: boolean; panose?: readonly number[]; familyClass?: number }

/** PANOSE family kind, then serif style, then the OS/2 family class: the font's own flags, no guessing from the name. */
export function categoryOf({ fixedPitch, panose = [], familyClass = 0 }: Flags): FontCategory {
  if (fixedPitch) return 'monospace'
  const [kind = 0, style = 0] = panose
  if (kind === 3) return 'script'
  if (kind === 4) return 'display'
  if (kind === 2 && style >= 11 && style <= 13) return 'sans-serif'
  if (kind === 2 && style >= 2 && style <= 10) return 'serif'
  const group = familyClass >> 8
  if (group === 8) return 'sans-serif'
  if ((group >= 1 && group <= 5) || group === 7) return 'serif'
  if (group === 10) return 'script'
  if (group === 9) return 'display'
  return 'unknown'
}

export type FontRead = { ok: true; info: FontInfo } | { ok: false; error: string }

const BAD = 'This font file could not be read. Export it again as ttf, otf or woff2.'

/** Family name, category and variable flag of a font file, read by fontkit. Only these go to the model. */
export function readFontInfo(bytes: Uint8Array): FontRead {
  try {
    const parsed = create(Buffer.from(bytes))
    const first = 'fonts' in parsed ? parsed.fonts[0] : parsed
    const family = first?.familyName?.trim()
    if (!first || !family) return { ok: false, error: BAD }
    // @types/fontkit does not describe these two tables, which hold the category hints.
    const font = first as typeof first & {
      post?: { isFixedPitch?: number }
      'OS/2'?: { panose?: number[]; sFamilyClass?: number }
    }
    return {
      ok: true,
      info: {
        family: family.slice(0, 60),
        category: categoryOf({
          fixedPitch: Boolean(font.post?.isFixedPitch),
          panose: font['OS/2']?.panose,
          familyClass: font['OS/2']?.sFamilyClass,
        }),
        variable: Object.keys(font.variationAxes ?? {}).length > 0,
      },
    }
  } catch {
    return { ok: false, error: BAD }
  }
}
