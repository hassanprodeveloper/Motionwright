import { parseHTML } from 'linkedom'
import { MAX_SITE_FONTS } from '@shared/brand-session'
import { colourOf } from './colour-parse'

type El = { getAttribute: (name: string) => string | null }

export type IconRef = { kind: 'icon' | 'apple-touch-icon' | 'og-image'; url: string; size?: string }

export type HtmlCues = {
  siteName: string
  themeColor?: string
  icons: IconRef[]
  stylesheets: string[]
  googleFonts: { family: string; source: 'google-fonts'; count: number }[]
}

/** http(s) only: no javascript:, data: or file: address ever leaves this function. */
const resolve = (href: string | null, base: string): string | undefined => {
  if (!href) return undefined
  try {
    const u = new URL(href.trim(), base)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : undefined
  } catch {
    return undefined
  }
}

const clean = (text: string, max: number): string =>
  text.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max)

/** Family names in a fonts.googleapis.com css or css2 address. */
export function googleFamilies(href: string): string[] {
  try {
    const u = new URL(href)
    if (u.hostname !== 'fonts.googleapis.com') return []
    return u.searchParams
      .getAll('family')
      .flatMap((f) => f.split('|'))
      .map((f) => clean((f.split(':')[0] ?? '').replace(/\+/g, ' '), 60))
      .filter(Boolean)
  } catch {
    return []
  }
}

/**
 * Site cues from the HTML of one page with linkedom (no script runs, nothing loads): name, theme colour,
 * icon and og:image addresses, stylesheet addresses and Google Fonts families. Pure.
 */
export function htmlCues(html: string, pageUrl: string): HtmlCues {
  const { document } = parseHTML(html)
  const meta = (attr: 'name' | 'property', key: string): El[] => [
    ...document.querySelectorAll(`meta[${attr}="${key}"]`),
  ]
  const host = new URL(pageUrl).hostname
  const siteName = clean(
    meta('property', 'og:site_name')[0]?.getAttribute('content') ||
      document.querySelector('title')?.textContent ||
      host,
    100,
  )
  const themes = meta('name', 'theme-color').filter((m) => {
    const media = m.getAttribute('media') ?? ''
    return !media || !/dark/.test(media)
  })
  const themeColor = themes.map((m) => colourOf(m.getAttribute('content') ?? '')).find(Boolean)

  const icons: IconRef[] = []
  for (const l of document.querySelectorAll('link[rel]')) {
    const rel = (l.getAttribute('rel') ?? '').toLowerCase().split(/\s+/)
    const kind = rel.some((r: string) => r.startsWith('apple-touch-icon'))
      ? 'apple-touch-icon'
      : rel.includes('icon')
        ? 'icon'
        : undefined
    const url = resolve(l.getAttribute('href'), pageUrl)
    if (kind && url)
      icons.push({
        kind,
        url,
        ...(l.getAttribute('sizes') ? { size: clean(l.getAttribute('sizes') ?? '', 20) } : {}),
      })
  }
  const og = resolve(meta('property', 'og:image')[0]?.getAttribute('content') ?? null, pageUrl)
  if (og) icons.push({ kind: 'og-image', url: og })

  const sheets = [...document.querySelectorAll('link[rel~="stylesheet"]')].flatMap((l) => {
    const url = resolve(l.getAttribute('href'), pageUrl)
    return url ? [url] : []
  })
  const counts = new Map<string, number>()
  for (const s of sheets) for (const f of googleFamilies(s)) counts.set(f, (counts.get(f) ?? 0) + 1)
  const googleFonts = [...counts]
    .slice(0, MAX_SITE_FONTS)
    .map(([family, count]) => ({ family, source: 'google-fonts' as const, count }))
  return {
    siteName,
    ...(themeColor ? { themeColor } : {}),
    icons,
    stylesheets: sheets.filter((u) => new URL(u).hostname !== 'fonts.googleapis.com'),
    googleFonts,
  }
}
