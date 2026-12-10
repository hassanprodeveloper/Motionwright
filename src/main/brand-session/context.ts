import type { BrandKit } from '@shared/brand'
import type { BrandDraft, SiteCues, Swatch } from '@shared/brand-session'

const CAP = 6000

export type ContextInput = {
  draft: BrandDraft
  swatches: readonly Swatch[]
  site: SiteCues | null
  /** The kit being improved, or null for a new one. */
  kit: BrandKit | null
  hasLogo: boolean
  /** Labels of the logo concepts already shown, so the agent does not repeat them (spec 048). */
  concepts?: readonly string[]
  /** Fonts the user added, so the agent can name them in use_font (spec 048). */
  fonts?: readonly { id: string; family: string; category: string }[]
  researchOn: boolean
  decisions: readonly string[]
  knownStyles: readonly string[]
}

const label = (source: string | undefined, field: string): string =>
  source === 'site' && field.startsWith('fonts.')
    ? 'found on site'
    : field.startsWith('fonts.') && source
      ? 'suggested'
      : source
        ? `from ${source}`
        : 'unset'

/** The state the agent receives on every brand kit turn, built by code and capped at 6000 characters. */
export function brandSessionContext(i: ContextInput): string {
  const d = i.draft
  const row = (field: string, value: string | undefined, isFile?: boolean): string | undefined =>
    value
      ? `- ${field.split('.').pop()}: ${value} (${isFile ? 'your file' : label(d.sources[field], field)})`
      : undefined
  const draft = [
    row('name', d.name),
    ...(['primary', 'secondary', 'accent', 'background', 'text'] as const).map((r) =>
      row(`colors.${r}`, d.colors[r]),
    ),
    row('fonts.heading', d.fonts.heading, isOwn(i, d.fonts.heading)),
    row('fonts.body', d.fonts.body, isOwn(i, d.fonts.body)),
    row('tone', d.tone),
    row('style', d.style ?? undefined),
  ].filter((r): r is string => r !== undefined)
  const site = i.site
  const lines = [
    i.kit
      ? `Mode: improving the kit "${i.kit.name}". Current values: ${[...Object.entries(i.kit.colors)].map(([k, v]) => `${k} ${v}`).join(', ')}; fonts ${i.kit.fonts.heading.family} and ${i.kit.fonts.body.family}; tone "${i.kit.tone}". It changes only when the user presses Save.`
      : 'Mode: a new brand kit.',
    `Draft so far:\n${draft.length ? draft.join('\n') : '- nothing yet'}`,
    ...(i.fonts?.length
      ? [
          `Fonts the user added (files stay on their computer; use_font takes the id):\n${i.fonts.map((f) => `- ${f.id}: ${f.family} (${f.category}), used for: ${fontRoles(d, f.family)}`).join('\n')}`,
        ]
      : []),
    `Logo: ${i.hasLogo ? 'attached' : 'none attached'}`,
    ...(i.concepts?.length ? [`Logo concepts already shown: ${i.concepts.join(', ')}`] : []),
    `Logo colours (analyze_logo): ${i.swatches.length ? i.swatches.map((s) => `${s.hex} ${Math.round(s.share * 100)}% ${s.role}`).join(', ') : 'not read yet'}`,
    site
      ? `Site read: ${site.siteName} (${site.host}); theme ${site.themeColor ?? 'none'}; fonts ${site.fonts.map((f) => f.family).join(', ') || 'none'}; colours ${site.colours.map((c) => c.hex).join(', ') || 'none'}`
      : 'Site: not read yet',
    `Web research: ${i.researchOn ? 'on' : 'off (read_site_brand cannot be used)'}`,
    `Styles: ${i.knownStyles.join(', ')}`,
    ...(i.decisions.length ? [`Decisions:\n${i.decisions.map((x) => `- ${x}`).join('\n')}`] : []),
  ]
  return lines.join('\n').slice(0, CAP)
}

/** A family that matches a font file the user added in this session. */
const same = (a: string | undefined, b: string): boolean => a?.toLowerCase() === b.toLowerCase()
const isOwn = (i: ContextInput, family: string | undefined): boolean =>
  Boolean(family && i.fonts?.some((f) => same(family, f.family)))

const fontRoles = (d: BrandDraft, family: string): string =>
  (['heading', 'body'] as const).filter((r) => same(d.fonts[r], family)).join(' and ') ||
  'nothing yet'
