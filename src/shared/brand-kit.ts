import { z } from 'zod'
import { BrandVoice } from './brand-voice'
import { ElementRef } from './elements'

export { BrandVoice }

/**
 * Brand kit for the harness (spec 051, PRD R4/R6). Replaces `src/shared/brand.ts` in Phase 1.
 * Palette and fonts are enforced by the verify checks; logo, tone, voice and rules are advisory.
 * Saved at `<data>/kits/<id>.json`; every create/update is also snapshotted as an output of kind `brand-kit`.
 */
export const MAX_BRAND_KITS = 50
export const MAX_PALETTE = 10
export const MAX_RULES = 10

/** `#rrggbb`, stored lower case. */
export const HexColor = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Use a colour like #1a2b3c')
  .transform((s) => s.toLowerCase())
export type HexColor = z.infer<typeof HexColor>

export const PaletteRole = z.enum([
  'primary',
  'secondary',
  'accent',
  'background',
  'surface',
  'text',
  'muted',
])
export type PaletteRole = z.infer<typeof PaletteRole>
/** Every kit names these roles; layouts and checks rely on them. */
export const REQUIRED_ROLES: readonly PaletteRole[] = ['primary', 'background', 'text']

export const PaletteColor = z.strictObject({
  role: PaletteRole,
  hex: HexColor,
  /** The brand's own name for it, for example "Ember". */
  name: z.string().trim().min(1).max(30).optional(),
})
export type PaletteColor = z.infer<typeof PaletteColor>

export const Palette = z
  .array(PaletteColor)
  .min(REQUIRED_ROLES.length)
  .max(MAX_PALETTE)
  .refine((p) => REQUIRED_ROLES.every((r) => p.some((c) => c.role === r)), {
    message: `The palette needs the roles ${REQUIRED_ROLES.join(', ')}.`,
  })
  .refine((p) => new Set(p.map((c) => c.role)).size === p.length, {
    message: 'Each palette role appears once.',
  })

/** Families the font check always allows as fallbacks after a kit font. */
export const GENERIC_FAMILIES = [
  'serif',
  'sans-serif',
  'monospace',
  'system-ui',
  'cursive',
  'fantasy',
] as const

export const BrandFont = z.strictObject({
  family: z.string().trim().min(1).max(60),
  weights: z
    .array(z.number().int().min(100).max(900).multipleOf(100))
    .min(1)
    .max(9)
    .default([400, 700]),
  /** An uploaded font file from the element library; without one the family must be a system font. */
  element: ElementRef.refine((r) => r.kind === 'font', 'The element must be a font.').optional(),
})
export type BrandFont = z.infer<typeof BrandFont>

export const BrandRule = z.string().trim().min(3).max(160)
export const BrandRules = z.strictObject({
  do: z.array(BrandRule).max(MAX_RULES).default([]),
  dont: z.array(BrandRule).max(MAX_RULES).default([]),
})
export type BrandRules = z.infer<typeof BrandRules>

/** What the agent (brand_create) supplies. Strict: unknown keys are refused, not dropped. */
export const BrandKitDraft = z.strictObject({
  name: z.string().trim().min(1).max(60),
  palette: Palette,
  fonts: z.strictObject({ heading: BrandFont, body: BrandFont }),
  logo: ElementRef.refine(
    (r) => r.kind === 'logo' || r.kind === 'image',
    'The logo must be a logo or image element.',
  ).optional(),
  /** How the brand sounds, a few words: "warm, direct, no jargon". */
  tone: z.string().trim().max(200).default(''),
  /** The default narrator for audio tools. */
  voice: BrandVoice.optional(),
  rules: BrandRules.default({ do: [], dont: [] }),
})
export type BrandKitDraft = z.infer<typeof BrandKitDraft>

/** A partial change (brand_update): only the fields given change (no defaults). `logo`/`voice` null remove them. */
export const BrandKitPatch = z.strictObject({
  name: BrandKitDraft.shape.name.optional(),
  palette: Palette.optional(),
  fonts: z.strictObject({ heading: BrandFont, body: BrandFont }).partial().optional(),
  logo: BrandKitDraft.shape.logo.unwrap().nullable().optional(),
  tone: z.string().trim().max(200).optional(),
  voice: BrandVoice.nullable().optional(),
  rules: z
    .strictObject({
      do: z.array(BrandRule).max(MAX_RULES),
      dont: z.array(BrandRule).max(MAX_RULES),
    })
    .partial()
    .optional(),
})
export type BrandKitPatch = z.infer<typeof BrandKitPatch>

export const BrandKit = BrandKitDraft.extend({
  id: z.uuid(),
  /** Absent means saved. Kits in progress are `BrandKitInProgress`, not `BrandKit`. */
  status: z.literal('saved').optional(),
  /** Starts at 1; every update adds 1. */
  version: z.number().int().min(1),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  /** The session that made the kit, if any. */
  sourceSessionId: z.uuid().optional(),
})
export type BrandKit = z.infer<typeof BrandKit>

/**
 * A kit being made in a chat (spec 057): saved as a draft once it has a name, and turned into a `BrandKit` by
 * itself when it has a name, five colours and two fonts. Stored in the kits folder like a kit.
 */
export const UNNAMED_DRAFT = 'Untitled kit'
export const BrandKitInProgress = z.strictObject({
  id: z.uuid(),
  status: z.literal('draft'),
  name: z.string().trim().min(1).max(60),
  palette: z.array(PaletteColor).max(MAX_PALETTE).default([]),
  fonts: z.strictObject({ heading: BrandFont.optional(), body: BrandFont.optional() }).default({}),
  tone: z.string().trim().max(200).default(''),
  /** The chat that makes it; the draft card opens it. */
  sourceSessionId: z.uuid(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})
export type BrandKitInProgress = z.infer<typeof BrandKitInProgress>

/** One row of the kit list (brand:list, brand_list). */
export const BrandKitSummary = z.object({
  id: z.uuid(),
  /** `draft` kits are still being made in the chat `sessionId`. */
  status: z.enum(['draft', 'saved']).default('saved'),
  sessionId: z.uuid().optional(),
  name: z.string(),
  version: z.number().int().min(1),
  updatedAt: z.iso.datetime(),
  /** Hex values in palette order, at most 5, for a colour strip. */
  swatch: z.array(z.string()).max(5),
})
export type BrandKitSummary = z.infer<typeof BrandKitSummary>
