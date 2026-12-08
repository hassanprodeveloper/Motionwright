import { MAX_SOURCES } from '@shared/research'
import type { SearchResult } from '@shared/research'

/** Web text is untrusted data (ADR 0012). Everything that reaches the agent or the screen passes through here. */

export const TITLE_MAX = 200
export const SNIPPET_MAX = 300
export const PAGE_MAX = 8000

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
] as const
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

/** Validates raw search hits: http(s) with a host, no duplicates, limited text, at most 8. */
export function sanitizeResults(raw: readonly unknown[]): SearchResult[] {
  const out: SearchResult[] = []
  const seen = new Set<string>()
  for (const item of raw) {
    if (typeof item !== 'object' || item === null) continue
    const { title, url, snippet } = item as Record<string, unknown>
    if (typeof title !== 'string' || typeof url !== 'string') continue
    let parsed: URL
    try {
      parsed = new URL(url.trim())
    } catch {
      continue
    }
    if (!/^https?:$/.test(parsed.protocol) || !parsed.hostname) continue
    parsed.username = ''
    parsed.password = ''
    if (seen.has(parsed.href)) continue
    seen.add(parsed.href)
    const cleanSnippet = typeof snippet === 'string' ? cleanText(snippet, SNIPPET_MAX) : ''
    out.push({
      title: cleanText(title, TITLE_MAX) || parsed.hostname,
      url: parsed.href,
      ...(cleanSnippet ? { snippet: cleanSnippet } : {}),
    })
    if (out.length === MAX_SOURCES) break
  }
  return out
}

/** The only form in which search results reach the agent. Nothing inside can close the wrapper. */
export function wrapResults(results: readonly SearchResult[]): string {
  const lines = results.map(
    (r, i) => `${i + 1}. ${r.title} (${r.url})${r.snippet ? `\n   ${r.snippet}` : ''}`,
  )
  return `<search_results untrusted="true">\n${noBrackets(lines.join('\n')) || '(no results)'}\n</search_results>`
}

/** Page Markdown for the agent: text only, no images, no tags, cut at a paragraph. */
export function sanitizeMarkdown(markdown: string, max: number = PAGE_MAX): string {
  const text = strip(markdown.replace(IMAGES, ''))
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  if (text.length <= max) return text
  const head = text.slice(0, max)
  const cut = head.lastIndexOf('\n\n')
  return (cut > 0 ? head.slice(0, cut) : head).trim()
}

export function wrapPage(url: string, markdown: string): string {
  const attr = url.replace(/["<>\s]/g, (c) => encodeURIComponent(c))
  return `<page_content untrusted="true" url="${attr}">\n${noBrackets(markdown)}\n</page_content>`
}
