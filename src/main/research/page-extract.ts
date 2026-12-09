import { Defuddle } from 'defuddle/node'
import { parseHTML } from 'linkedom'
import { cleanText, sanitizeMarkdown } from './sanitize'

export type ExtractedPage = { title: string; site: string; markdown: string }

export const EMPTY_PAGE =
  'This page has almost no text; it probably needs a browser to show its content.'
const MIN_WORDS = 15

/**
 * Page HTML to title and Markdown with linkedom and Defuddle (ADR 0018). linkedom runs no scripts and loads
 * nothing, which was checked inside the real Electron process (spec 011). The Markdown is sanitised here.
 */
export async function extractPage(html: string, url: string): Promise<ExtractedPage> {
  const { document } = parseHTML(html)
  const result = await Defuddle(document, url, { markdown: true })
  const markdown = sanitizeMarkdown(result.content)
  return {
    title: cleanText(result.title || new URL(url).hostname, 200),
    site: cleanText(result.site || new URL(url).hostname, 100),
    markdown: markdown.split(/\s+/).filter(Boolean).length < MIN_WORDS ? EMPTY_PAGE : markdown,
  }
}
