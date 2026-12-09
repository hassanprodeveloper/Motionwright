import type { SiteCues } from '@shared/brand-session'
import { cleanText } from '../research/sanitize'

/**
 * The only form in which a site's cues reach the agent (spec 012, ADR 0012): values, no addresses, no files.
 * Every text passes `cleanText`, which removes angle brackets, so nothing inside can close the wrapper.
 */
export function wrapCues(c: SiteCues): string {
  const line = (label: string, value: string | undefined): string[] =>
    value ? [`${label}: ${value}`] : []
  const lines = [
    ...line('Site', `${cleanText(c.siteName, 100)} (${c.host})`),
    ...line('Theme colour', c.themeColor),
    ...line('Fonts', c.fonts.map((f) => `${f.family} (${f.source})`).join(', ')),
    ...line('Colours', c.colours.map((x) => `${x.hex} (x${x.count})`).join(', ')),
    ...line(
      'Logo candidates',
      c.icons
        .map((i) => `candidate ${i.candidateId} ${i.kind}${i.size ? ` ${i.size}` : ''}`)
        .join('; '),
    ),
    ...line('About', c.about ? cleanText(c.about, 600) : undefined),
  ]
  return `<site_cues untrusted="true">\n${lines.join('\n')}\n</site_cues>`
}
