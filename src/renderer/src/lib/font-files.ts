import { FONT_EXTENSIONS } from '@shared/brand'

type FileLike = { name: string; type: string }

/** The file dialog of the "Add font" control: the same three types as the kit editor (spec 010). */
export const FONT_ACCEPT = FONT_EXTENSIONS.map((e) => `.${e}`).join(',')
/** The spec 010 line, shown with the control. */
export const FONT_RIGHTS_NOTICE =
  'Use fonts you have the right to use. Files stay on this computer.'

const MIME = new Set(['font/ttf', 'font/otf', 'font/woff2', 'application/x-font-ttf'])

/** A quick look by name or mime; main checks the bytes again. */
export function isFontFile(file: FileLike): boolean {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  return (FONT_EXTENSIONS as readonly string[]).includes(ext) || MIME.has(file.type)
}

/** Fonts go to the draft, everything else stays an attachment. */
export function splitFontFiles<T extends FileLike>(
  files: readonly T[],
): { fonts: T[]; others: T[] } {
  return {
    fonts: files.filter((f) => isFontFile(f)),
    others: files.filter((f) => !isFontFile(f)),
  }
}
