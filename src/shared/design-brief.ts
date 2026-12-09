import { z } from 'zod'
import { HexColor } from './brand'
import { MusicSetting } from './library'
import { DestinationId, Kind } from './presets/schema'

/** Design brief (spec 014, ADR 0014): the parsed form of a DESIGN.md style Markdown file. */

export const BRIEF_VERSION = 1
/** Total size of a brief as text; the same cap applies to what the user pastes. */
export const BRIEF_MAX = 12_000
export const NOTE_LINE_MAX = 200
export const DESIGN_NOTES_MAX = 4000
export const MAX_COLORS = 12
export const MAX_TYPE_ROLES = 6

const Token = z.string().regex(/^[a-z][a-z0-9-]{0,29}$/, 'Use a lowercase token name')
const Line = z.string().max(NOTE_LINE_MAX)

export const BriefTypography = z.object({
  family: z.string().trim().min(1).max(60),
  size: z
    .string()
    .regex(/^\d{1,4}(px|em|rem)$/)
    .optional(),
  weight: z.number().int().min(100).max(900).optional(),
})
export type BriefTypography = z.infer<typeof BriefTypography>

export const BriefMotion = z.object({
  pace: z.enum(['slow', 'medium', 'fast']).optional(),
  durationMs: z.number().int().min(0).max(10_000).optional(),
  easing: z.string().max(60).optional(),
})

const NonNullVoice = z.string().min(1).max(80)

export const DesignBrief = z.object({
  version: z.literal(BRIEF_VERSION),
  name: z.string().trim().min(1).max(80),
  colors: z.record(Token, HexColor).refine((c) => Object.keys(c).length <= MAX_COLORS, {
    message: `At most ${MAX_COLORS} colours`,
  }),
  typography: z
    .record(Token, BriefTypography)
    .refine((t) => Object.keys(t).length <= MAX_TYPE_ROLES, {
      message: `At most ${MAX_TYPE_ROLES} type roles`,
    }),
  motion: BriefMotion,
  layout: z.string().max(400),
  audio: z.object({
    voice: z.object({ id: NonNullVoice, speed: z.number().min(0.5).max(2) }).nullable(),
    music: MusicSetting,
    captions: z.boolean(),
  }),
  style: z.string().max(60).nullable(),
  source: z.object({
    /** Informational only: a brief never changes the kind or destination of a generation (ADR 0010). */
    kind: Kind.optional(),
    destination: DestinationId.optional(),
    brandKit: z.string().max(60).nullable(),
    appVersion: z.string().max(20).optional(),
    created: z.string().max(30).optional(),
  }),
  notes: z.object({
    overview: z.string().max(600),
    tone: z.string().max(300),
    dos: z.array(Line).max(8),
    donts: z.array(Line).max(8),
    /** Text of sections this app does not know; kept, never an error (DESIGN.md consumer rules). */
    other: z.string().max(600),
  }),
})
export type DesignBrief = z.infer<typeof DesignBrief>

export const BriefCheck = z.object({
  ok: z.boolean(),
  errors: z.array(z.string()),
  /** One line the UI shows once a brief is valid, e.g. "Spring Reel: 5 colours, 2 fonts, fast". */
  summary: z.string(),
  /** The brief's name, when valid. */
  name: z.string().optional(),
})
export type BriefCheck = z.infer<typeof BriefCheck>
