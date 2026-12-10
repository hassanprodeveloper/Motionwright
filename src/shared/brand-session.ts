import { z } from 'zod'
import { BrandColors, BrandKit, BrandName, HexColor } from './brand'
import { FontInfo, UseFontInput } from './brand-font'
import { FontCheck } from './fonts'

/** AI-assisted brand kit (spec 012). A session is a chat scope with its own folder; it is never a generation. */

export const MAX_OPEN_SESSIONS = 10
export const MAX_SWATCHES = 6
export const MAX_SITE_FONTS = 6
export const MAX_SITE_COLOURS = 8
export const MAX_ABOUT = 600
export const MAX_RASTER_BYTES = 512 * 1024
export const MIN_CONTRAST = 4.5

export const DraftSource = z.enum([
  'logo',
  'site',
  'user',
  'neutral',
  'description',
  'model',
  /** A colour made by code in suggest_palette (spec 049). */
  'generated',
])
export type DraftSource = z.infer<typeof DraftSource>

export const BrandSession = z.object({
  id: z.uuid(),
  /** The kit being improved, or null for a new one. */
  kitId: z.uuid().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  sessionId: z.string().optional(),
  /** The logo candidate already copied into the kit this session made, so a later sync copies it only when it changes. */
  syncedLogo: z.string().optional(),
  /** The font file (by id) already copied into the kit for each role, so a later sync copies it only when it changes (spec 048). */
  syncedFonts: z.object({ heading: z.string().optional(), body: z.string().optional() }).optional(),
  status: z.enum(['open', 'saved', 'discarded']),
})
export type BrandSession = z.infer<typeof BrandSession>

/** One row of "Drafts in progress". */
export const BrandSessionListItem = z.object({
  id: z.uuid(),
  kitId: z.uuid().nullable(),
  name: z.string(),
  updatedAt: z.string(),
})
export type BrandSessionListItem = z.infer<typeof BrandSessionListItem>

export const Swatch = z.object({
  hex: HexColor,
  share: z.number().min(0).max(1),
  role: z.enum(['dark', 'light', 'vivid', 'muted']),
})
export type Swatch = z.infer<typeof Swatch>

export const ColorRole = z.enum(['primary', 'secondary', 'accent', 'background', 'text'])
export type ColorRole = z.infer<typeof ColorRole>

const FontName = z.string().trim().min(1).max(60)
const Fonts = z.object({ heading: FontName.optional(), body: FontName.optional() })

/** What the draft holds so far; every field carries where it came from. */
export const BrandDraft = z.object({
  name: z.string().max(60).optional(),
  colors: BrandColors.partial(),
  fonts: Fonts,
  tone: z.string().max(200).optional(),
  style: z.string().nullable().optional(),
  /** Candidate id of the chosen logo. */
  logo: z.string().optional(),
  /** Keys: name, tone, style, colors.<role>, fonts.<role>. */
  sources: z.record(z.string(), DraftSource),
})
export type BrandDraft = z.infer<typeof BrandDraft>

export const FontCue = z.object({
  family: z.string(),
  source: z.enum(['css', 'google-fonts']),
  count: z.number().int(),
})
export const IconCue = z.object({
  candidateId: z.string(),
  kind: z.enum(['icon', 'apple-touch-icon', 'og-image']),
  size: z.string().optional(),
})
export const SiteCues = z.object({
  siteName: z.string(),
  host: z.string(),
  themeColor: HexColor.optional(),
  icons: z.array(IconCue),
  fonts: z.array(FontCue).max(MAX_SITE_FONTS),
  colours: z.array(z.object({ hex: HexColor, count: z.number().int() })).max(MAX_SITE_COLOURS),
  about: z.string().max(MAX_ABOUT).optional(),
})
export type SiteCues = z.infer<typeof SiteCues>

export const Candidate = z.object({
  id: z.string(),
  kind: z.enum(['upload', 'icon', 'apple-touch-icon', 'og-image', 'designed', 'font']),
  /** An uploaded font: family and category read from the file (spec 048). */
  font: FontInfo.optional(),
  /** A logo Claude designed: its short name and the idea behind it (spec 048). */
  label: z.string().max(40).optional(),
  idea: z.string().max(200).optional(),
  /** Where it came from: the site host, or undefined for the user's own file. */
  host: z.string().optional(),
  file: z.string(),
  width: z.number().int().optional(),
  height: z.number().int().optional(),
  /** `app-media://brand-session/<id>/<file>` */
  previewUrl: z.string(),
})
export type Candidate = z.infer<typeof Candidate>

export const DraftView = z.object({
  session: BrandSession,
  draft: BrandDraft,
  swatches: z.array(Swatch),
  site: SiteCues.nullable(),
  candidates: z.array(Candidate),
  /** The kit being improved, so the panel can show what changes. */
  kit: BrandKit.nullable(),
  /** Whether the draft's fonts can be used in a video: installed, embedded, or refused (spec 048, task 7). */
  fontChecks: z.object({ heading: FontCheck.optional(), body: FontCheck.optional() }).optional(),
})
export type DraftView = z.infer<typeof DraftView>

/** The agent's patch: colours only as hex, fonts as family names. Code decides what is accepted. */
export const ProposePatch = z.object({
  name: BrandName.optional(),
  colors: BrandColors.partial().optional(),
  fonts: Fonts.optional(),
  tone: z.string().max(200).optional(),
  style: z.string().nullable().optional(),
})
export type ProposePatch = z.infer<typeof ProposePatch>

export const MAX_LOGO_SVG = 60_000
const LogoSvg = z.string().trim().min(20).max(MAX_LOGO_SVG)
/** One logo concept: an SVG drawn by the model, a short name, and the idea (method and metaphor) behind it. */
export const LogoConceptInput = z.object({
  label: z.string().trim().min(1).max(40),
  idea: z.string().trim().min(1).max(200),
  svg: LogoSvg,
})
export type LogoConceptInput = z.infer<typeof LogoConceptInput>

/** One checked palette (spec 049): five roles, every colour made or kept by code, with its contrast results. */
export const PaletteOption = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(40),
  reason: z.string().min(1).max(200),
  swatches: z.array(z.object({ role: ColorRole, hex: HexColor })).length(5),
  badges: z.array(z.object({ label: z.string(), ratio: z.number(), pass: z.boolean() })),
  recommended: z.boolean().optional(),
  /** Plain-language colour-blindness warnings the code could not fix (spec 049); absent in old sessions. */
  warnings: z.array(z.string().max(120)).default([]),
})
export type PaletteOption = z.infer<typeof PaletteOption>

export const PALETTE_MODES = ['industry', 'harmony', 'seed', 'mood', 'keep'] as const
export const MOODS = ['playful', 'calm', 'bold', 'premium', 'warm', 'cool', 'energetic'] as const
export const HARMONIES = ['analogous', 'complementary', 'triadic', 'split-complementary'] as const
const Words = z.string().trim().min(1).max(60)
/** What the agent may choose; colours are made in code (ADR 0001). A seed must be a colour the user or a read gave. */
export const SuggestPaletteInput = z.object({
  mode: z.enum(PALETTE_MODES),
  seed: z.array(HexColor).max(3).optional(),
  harmony: z.enum(HARMONIES).optional(),
  /** Mode "mood": the feeling of the brand; each word maps to fixed hue, saturation, lightness and easing. */
  mood: z.enum(MOODS).optional(),
  /** `both` makes a light and a dark set of the same palettes (spec 049); it replaces `appearance`. */
  variant: z.enum(['light', 'dark', 'both']).optional(),
  appearance: z.enum(['light', 'dark']).optional(),
  industry: Words.optional(),
  attributes: z.array(Words).max(6).optional(),
  audience: Words.optional(),
  usage: Words.optional(),
  /** Colours to keep away from: names ("brown") or hex codes the user gave. Code filters by hue distance. */
  avoid: z.array(z.string().trim().min(1).max(30)).max(6).optional(),
  /** Colours the user wants kept exactly (main, accent, second, in that order); only the other roles are generated. */
  keep: z.array(HexColor).max(3).optional(),
  count: z.number().int().min(1).max(3).default(3),
})
export type SuggestPaletteInput = z.infer<typeof SuggestPaletteInput>

/** tint_scale (spec 049): one colour already in the draft or given by the user; the scale is built in code. */
export const TintScaleInput = z.object({
  color: HexColor,
  appearance: z.enum(['light', 'dark']).optional(),
})
export type TintScaleInput = z.infer<typeof TintScaleInput>

export const brandSessionTools = {
  analyze_logo: z.object({}),
  read_site_brand: z.object({ url: z.string().trim().min(1) }),
  propose_kit: z.object({ patch: ProposePatch }),
  /** Checks an SVG logo against the logo rules without saving it (spec 048). */
  audit_logo: z.object({ svg: LogoSvg }),
  /** Uses a font file the user added (by candidate id) as the heading font, the body font or both. */
  use_font: UseFontInput,
  /** Shows 1 to 3 checked logo concepts in the chat as the concept checkpoint; the user picks one. */
  propose_logo: z.object({
    concepts: z.array(LogoConceptInput).min(1).max(3),
    recommended: z.string().trim().min(1).max(40).optional(),
  }),
  /** Makes 1 to 3 checked palettes and shows them as a card; the user picks (spec 049). */
  suggest_palette: SuggestPaletteInput,
  /** A 50 to 950 shade scale of one colour as a palette option; saves nothing (spec 049). */
  tint_scale: TintScaleInput,
} as const

export const SessionRef = z.object({ id: z.uuid() })

/** A hand edit in the panel. Source is `user`, so any valid hex is accepted. */
export const SessionEdit = z.object({
  name: BrandName.optional(),
  tone: z.string().max(200).optional(),
  colors: BrandColors.partial().optional(),
  fonts: Fonts.optional(),
})
export type SessionEdit = z.infer<typeof SessionEdit>

export { HexColor }

/** The reasons a draft cannot be saved yet (empty when it can). Pure; used by main and the panel. */
export function draftProblems(d: BrandDraft): string[] {
  const out: string[] = []
  if (!d.name?.trim()) out.push('Give the kit a name.')
  for (const role of ColorRole.options) if (!d.colors[role]) out.push(`Choose a ${role} colour.`)
  if (!d.fonts.heading || !d.fonts.body) out.push('Choose a heading font and a body font.')
  return out
}
