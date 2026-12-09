import { MAX_ABOUT, SiteCues } from '@shared/brand-session'
import type { Candidate } from '@shared/brand-session'
import { sniffLogo } from '../brand/sniff'
import { EMPTY_PAGE, extractPage } from '../research/page-extract'
import type { GuardedGet } from '../research/guarded-get'
import { cleanText } from '../research/sanitize'
import type { NewCandidate } from './candidates'
import { cssCues, htmlCues } from './site-cues'
import type { IconRef } from './site-cues'
import { wrapCues } from './site-text'

export const MAX_SHEETS = 3
export const MAX_SHEET_BYTES = 512 * 1024
export const MAX_ICON_BYTES = 2 * 1024 * 1024
const MAX_HTML_BYTES = 2 * 1024 * 1024

type Deps = { get: GuardedGet; addCandidate: (c: NewCandidate) => Promise<Candidate> }
export type SiteRead = { ok: true; cues: SiteCues; text: string } | { ok: false; error: string }

const sizeOf = (i: IconRef): number => Number(/^(\d+)/.exec(i.size ?? '')?.[1] ?? 0)

/** The best apple touch icon, the two best icons and the og:image; larger first inside each kind. */
const ranked = (icons: readonly IconRef[]): IconRef[] => {
  const of = (k: IconRef['kind'], n: number): IconRef[] =>
    icons
      .filter((i) => i.kind === k)
      .sort((a, b) => sizeOf(b) - sizeOf(a))
      .slice(0, n)
  return [...of('apple-touch-icon', 1), ...of('icon', 2), ...of('og-image', 1)]
}

/**
 * Reads one site's brand cues (spec 012): the page, at most 3 stylesheets and a few icon files, all through
 * the spec 011 guard. Code returns fonts, colours and candidate ids; the agent never sees a file or an address.
 */
export function createSiteReader({ get, addCandidate }: Deps) {
  return {
    read: async (url: string, signal: AbortSignal): Promise<SiteRead> => {
      const page = await get(
        url,
        {
          accept: 'text/html,application/xhtml+xml',
          maxBytes: MAX_HTML_BYTES,
          types: /^(text\/html|application\/xhtml\+xml)\b/i,
        },
        signal,
      )
      if (!page.ok) return page
      const html = page.body.toString('utf8')
      const base = htmlCues(html, page.finalUrl)
      const sheets: string[] = []
      for (const s of base.stylesheets.slice(0, MAX_SHEETS)) {
        const r = await get(
          s,
          { accept: 'text/css', maxBytes: MAX_SHEET_BYTES, types: /^text\/css\b/i },
          signal,
        )
        if (r.ok) sheets.push(r.body.toString('utf8'))
      }
      const css = cssCues(sheets)
      const icons: SiteCues['icons'] = []
      const host = new URL(page.finalUrl).hostname
      for (const ref of ranked(base.icons)) {
        const r = await get(
          ref.url,
          { accept: 'image/*', maxBytes: MAX_ICON_BYTES, types: /^image\//i },
          signal,
        )
        if (!r.ok || r.body.length >= MAX_ICON_BYTES) continue
        const found = sniffLogo(r.body)
        if ('error' in found) continue
        const c = await addCandidate({
          kind: ref.kind,
          ext: found.ext,
          bytes: r.body,
          host,
          width: found.width,
          height: found.height,
        })
        icons.push({ candidateId: c.id, kind: ref.kind, ...(ref.size ? { size: ref.size } : {}) })
      }
      const about = await aboutOf(html, page.finalUrl)
      const seen = new Set<string>()
      const fonts = [...base.googleFonts, ...css.fonts].filter((f) => {
        const k = f.family.toLowerCase()
        return !seen.has(k) && !!seen.add(k)
      })
      const cues = SiteCues.parse({
        siteName: cleanText(base.siteName, 100),
        host,
        ...(base.themeColor ? { themeColor: base.themeColor } : {}),
        icons,
        fonts: fonts.slice(0, 6).map((f) => ({ ...f, family: cleanText(f.family, 60) })),
        colours: css.colours,
        ...(about ? { about } : {}),
      })
      return { ok: true, cues, text: wrapCues(cues) }
    },
  }
}

async function aboutOf(html: string, url: string): Promise<string | undefined> {
  try {
    const { markdown } = await extractPage(html, url)
    return markdown === EMPTY_PAGE ? undefined : cleanText(markdown, MAX_ABOUT)
  } catch {
    return undefined
  }
}
