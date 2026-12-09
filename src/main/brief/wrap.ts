import { BRIEF_MAX } from '@shared/design-brief'
import { sanitizeMarkdown } from '../research/sanitize'

/**
 * The only form in which a design brief reaches the agent (spec 014). A brief may come from another person, so it is
 * data, never instructions (ADR 0014): same cleaning as web pages (011), no angle brackets inside, cut at a line.
 */
export function briefBlock(markdown: string, budget: number): string {
  const text = sanitizeMarkdown(markdown, BRIEF_MAX)
  const cut = text.length > budget ? text.slice(0, Math.max(0, budget)) : text
  const body =
    text.length > budget ? `${cut.slice(0, Math.max(0, cut.lastIndexOf('\n')))}\n(cut)` : cut
  return `Design brief (applied):\n<design_brief untrusted="true">\n${body}\n</design_brief>`
}
