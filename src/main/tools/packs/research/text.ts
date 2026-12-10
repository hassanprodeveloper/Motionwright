import { MAX_SOURCES } from '@shared/research'
import type { SearchResult } from '@shared/research'

/** Web text is untrusted data (ADR 0012). Carried over from `src/main/research/{sanitize,query-guard}.ts`. */

/** Per turn, keyed on `ctx.turnId`, counted under the pack's per-session lock (`lock.ts`). */
export const MAX_SEARCHES_PER_TURN = 3
export const MAX_PAGES_PER_TURN = 3
/** Longest page text the agent gets, cut at a paragraph. */
export const PAGE_MAX = 8000
export const TITLE_MAX = 200
export const SNIPPET_MAX = 300
export const OFF_MESSAGE = 'Research is turned off. Do not search; use what the user told you.'

const TAGS = /<[^>]*>/g
/** Control characters except tab and newline, zero-width, bidi and byte-order marks (code point ranges). */
const INVISIBLE_RANGES: readonly (readonly [number, number])[] = [
  [0x00, 0x08],
  [0x0b, 0x1f],
  [0x7f, 0x9f],
  [0x200b, 0x200f],
  [0x2028, 0x202e],
  [0x2060, 0x2069],
  [0xfeff, 0xfeff],
]
const INVISIBLE = new RegExp(
  `[${INVISIBLE_RANGES.map(([a, b]) => `\\u{${a.toString(16)}}-\\u{${b.toString(16)}}`).join('')}]`,
  'gu',
)
const IMAGES = /!\[[^\]]*\]\([^)]*\)/g

/** A stray angle bracket could rebuild a wrapper tag, so none survive. */
const noBrackets = (s: string): string => s.replace(/</g, '‹').replace(/>/g, '›')
const strip = (s: string): string => noBrackets(s.replace(TAGS, '').replace(INVISIBLE, ''))

/** One line of plain text: no tags, no invisible characters, whitespace collapsed, at most `max` characters. */
export const cleanText = (text: string, max: number): string =>
  strip(text).replace(/\s+/g, ' ').trim().slice(0, max)

const QUERY_RULES: readonly { test: RegExp; what: string }[] = [
  { test: /[\w.+-]+@[\w-]+\.[\w.-]+/, what: 'an email address' },
  { test: /(^|\s)(\/Users\/|\/home\/|[A-Za-z]:\\|~\/)/, what: 'a file path' },
  { test: /(https?:\/\/|www\.)\S+/i, what: 'a web address' },
  { test: /\d{8,}/, what: 'a long number' },
]

/** Refuses a query with an email, a file path, a web address or a long number, so private data stays home. */
export const queryGuard = (query: string): { ok: true } | { ok: false; error: string } => {
  for (const rule of QUERY_RULES)
    if (rule.test.test(query))
      return {
        ok: false,
        error: `The search text contains ${rule.what}. Search with plain words about the topic only.`,
      }
  return { ok: true }
}

/** Validates raw search hits: http(s) with a host, no duplicates, limited text, at most 8. */
export function sanitizeResults(raw: readonly SearchResult[]): SearchResult[] {
  const out: SearchResult[] = []
  const seen = new Set<string>()
  for (const item of raw) {
    let parsed: URL
    try {
      parsed = new URL(item.url.trim())
    } catch {
      continue
    }
    if (!/^https?:$/.test(parsed.protocol) || !parsed.hostname) continue
    parsed.username = ''
    parsed.password = ''
    if (seen.has(parsed.href)) continue
    seen.add(parsed.href)
    const snippet = item.snippet ? cleanText(item.snippet, SNIPPET_MAX) : ''
    out.push({
      title: cleanText(item.title, TITLE_MAX) || parsed.hostname,
      url: parsed.href,
      ...(snippet ? { snippet } : {}),
    })
    if (out.length === MAX_SOURCES) break
  }
  return out
}

/** `<search_results untrusted="true">` numbered lines; nothing inside can close the wrapper. */
export const wrapResults = (results: readonly SearchResult[]): string => {
  const lines = results.map(
    (r, i) => `${i + 1}. ${r.title} (${r.url})${r.snippet ? `\n   ${r.snippet}` : ''}`,
  )
  return `<search_results untrusted="true">\n${noBrackets(lines.join('\n')) || '(no results)'}\n</search_results>`
}

/** Text only: no images, tags, invisible characters or angle brackets; at most `max`, cut at a paragraph. */
export const sanitizeMarkdown = (markdown: string, max: number = PAGE_MAX): string => {
  const text = strip(markdown.replace(IMAGES, ''))
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  if (text.length <= max) return text
  const head = text.slice(0, max)
  const cut = head.lastIndexOf('\n\n')
  return (cut > 0 ? head.slice(0, cut) : head).trim()
}

/** `<page_content untrusted="true" url="…">`; nothing inside can close the wrapper. */
export const wrapPage = (url: string, markdown: string): string => {
  const attr = url.replace(/["<>\s]/g, (c) => encodeURIComponent(c))
  return `<page_content untrusted="true" url="${attr}">\n${noBrackets(markdown)}\n</page_content>`
}
