import { MIN_CONTRAST } from '@shared/brand-session'
import { fontStateText } from '@shared/fonts'
import type { FontCheck } from '@shared/fonts'
import type { BrandDraft, DraftSource, ProposePatch, SiteCues, Swatch } from '@shared/brand-session'
import { contrastRatio } from './contrast'
import { hexesIn, isNeutral } from './swatches'

export type ProposeContext = {
  draft: BrandDraft
  swatches: readonly Swatch[]
  site: SiteCues | null
  /** Text the user wrote in this session's chat. */
  userTexts: readonly string[]
  knownStyles: readonly string[]
  /** The usable check of each font in the patch (spec 048, task 7); an unusable one refuses the patch. */
  fontChecks?: Partial<Record<'heading' | 'body', FontCheck>>
  /** Roles that hold a font file the user added: kept unless the user asks for the other font (spec 048). */
  ownFonts?: Partial<Record<'heading' | 'body', true>>
  /** Colours of the palettes suggest_palette made in this session (code-made, spec 049). */
  generated?: readonly string[]
}

export type ProposeResult =
  { ok: true; draft: BrandDraft; message: string } | { ok: false; error: string }

const lower = (s: string): string => s.toLowerCase()
const mentions = (texts: readonly string[], value: string): boolean =>
  texts.some((t) => lower(t).includes(lower(value)))

/** Where a colour came from, or undefined when it is not allowed (ADR 0001: colours come from code or the user). */
export function colourSource(hex: string, c: ProposeContext): DraftSource | undefined {
  const h = lower(hex)
  // A colour already in the draft (for example the kit being improved) stays allowed with its source.
  const kept = Object.entries(c.draft.colors).find(([, v]) => lower(v ?? '') === h)
  const keptSource = kept ? c.draft.sources[`colors.${kept[0]}`] : undefined
  if (keptSource && keptSource !== 'description' && keptSource !== 'model') return keptSource
  if (c.userTexts.some((t) => hexesIn(t).includes(h))) return 'user'
  if (c.swatches.some((s) => lower(s.hex) === h)) return 'logo'
  if (lower(c.site?.themeColor ?? '') === h || c.site?.colours.some((x) => lower(x.hex) === h))
    return 'site'
  if (c.generated?.some((g) => lower(g) === h)) return 'generated'
  return isNeutral(h) ? 'neutral' : undefined
}

const allowedList = (c: ProposeContext): string =>
  [
    ...c.swatches.map((s) => s.hex),
    ...(c.site?.themeColor ? [c.site.themeColor] : []),
    ...(c.site?.colours.map((x) => x.hex) ?? []),
    ...c.userTexts.flatMap(hexesIn),
  ]
    .filter((h, i, all) => all.indexOf(h) === i)
    .join(', ')

/** Text sources the code can vouch for; anything else is the model's own wording. */
function textSource(value: string, c: ProposeContext): DraftSource {
  if (mentions(c.userTexts, value)) return 'user'
  if (c.site && lower(c.site.siteName) === lower(value)) return 'site'
  return c.userTexts.length > 0 && !c.site && c.swatches.length === 0 ? 'description' : 'model'
}

const COLOUR_ROLES = ['primary', 'secondary', 'accent', 'background', 'text'] as const

/** Validates the agent's patch in code and merges it into the draft; the model never writes the draft directly. */
export function proposeKit(patch: ProposePatch, c: ProposeContext): ProposeResult {
  const sources: Record<string, DraftSource> = { ...c.draft.sources }
  const colors = { ...c.draft.colors }
  for (const role of COLOUR_ROLES) {
    const hex = patch.colors?.[role]
    if (!hex) continue
    const source = colourSource(hex, c)
    if (!source)
      return {
        ok: false,
        error: `${hex} is not a colour you were given. Allowed colours: ${allowedList(c) || 'none yet'}, plus white, black or a grey. Read the logo or the site first, or ask the user for a colour.`,
      }
    colors[role] = lower(hex)
    sources[`colors.${role}`] = source
  }
  if (colors.text && colors.background) {
    const ratio = contrastRatio(colors.text, colors.background)
    if (ratio < MIN_CONTRAST)
      return {
        ok: false,
        error: `The text colour ${colors.text} on the background ${colors.background} has a contrast of ${ratio.toFixed(2)} to 1; at least ${MIN_CONTRAST} to 1 is needed. Choose another pair.`,
      }
  }
  if (patch.style && !c.knownStyles.includes(patch.style))
    return {
      ok: false,
      error: `Unknown style "${patch.style}". Known styles: ${c.knownStyles.join(', ')}.`,
    }

  for (const check of Object.values(c.fontChecks ?? {}))
    if (check.state === 'unusable')
      return {
        ok: false,
        error: `${fontStateText(check)} The draft was not changed. Use an installed font, a catalogue font, or ask the user to add the font file.`,
      }

  const draft: BrandDraft = { ...c.draft, colors, fonts: { ...c.draft.fonts }, sources }
  if (patch.name) {
    draft.name = patch.name
    sources.name = textSource(patch.name, c)
  }
  if (patch.tone !== undefined) {
    draft.tone = patch.tone
    sources.tone = textSource(patch.tone, c)
  }
  if (patch.style !== undefined) {
    draft.style = patch.style
    sources.style = 'model'
  }
  const notes: string[] = []
  for (const role of ['heading', 'body'] as const) {
    const wanted = patch.fonts?.[role]
    if (!wanted) continue
    if (c.ownFonts?.[role]) {
      // An uploaded font stays unless the user asked for the other one (spec 048).
      if (lower(draft.fonts[role] ?? '') === lower(wanted)) continue
      if (!mentions(c.userTexts, wanted)) {
        notes.push(`The ${role} font is the user's uploaded font; it was not replaced.`)
        continue
      }
    }
    const onSite = c.site?.fonts.find((f) => lower(f.family) === lower(wanted))
    const check = c.fontChecks?.[role]
    draft.fonts[role] = check?.family ?? onSite?.family ?? wanted
    sources[`fonts.${role}`] = onSite ? 'site' : mentions(c.userTexts, wanted) ? 'user' : 'model'
    if (check) notes.push(fontStateText(check))
    else if (!onSite)
      notes.push(
        `${wanted} was not found on the site: the user must have it installed or upload the file.`,
      )
  }
  return {
    ok: true,
    draft,
    message: ['Draft updated. The user reviews it in the panel.', ...notes].join(' '),
  }
}
