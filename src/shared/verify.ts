import { z } from 'zod'
import { VersionId } from './outputs'

/** Verify loop (spec 051, PRD R6): deterministic checks, then a contact sheet the agent looks at. */
export const MAX_VERIFY_PASSES = 3
/** Findings listed in a tool summary; the rest are counted. */
export const MAX_LISTED_FINDINGS = 10

export const CheckCode = z.enum([
  'text-overflow',
  'off-canvas',
  'safe-area',
  'contrast',
  'small-text',
  'off-palette',
  'off-font',
  'canvas-size',
  'timing-bounds',
  'clip-bounds',
  'svg-structure',
  'svg-unsafe',
  'hyperframes',
  'alpha-background',
])
export type CheckCode = z.infer<typeof CheckCode>

export const VerifyFinding = z.object({
  code: CheckCode,
  severity: z.enum(['error', 'warning']),
  message: z.string().min(1).max(300),
  /** How the agent fixes it, one line. */
  fix: z.string().max(300).optional(),
  /** Selector, file, page or time the finding is about. */
  where: z.string().max(120).optional(),
})
export type VerifyFinding = z.infer<typeof VerifyFinding>

const Rect = z.object({
  x: z.number(),
  y: z.number(),
  width: z.number().nonnegative(),
  height: z.number().nonnegative(),
})
export type Rect = z.infer<typeof Rect>

/** One element measured in the browser (`src/main/verify/measure.ts`). */
export const LayoutBox = z.object({
  selector: z.string().max(200),
  role: z.enum(['text', 'image', 'logo', 'box']),
  /** Visible text, cut to 200 chars; empty for non-text boxes. */
  text: z.string().max(200),
  page: z.number().int().min(0).default(0),
  rect: Rect,
  client: z.object({ width: z.number().nonnegative(), height: z.number().nonnegative() }),
  scroll: z.object({ width: z.number().nonnegative(), height: z.number().nonnegative() }),
  /** Computed colours as `rgb(...)`/`rgba(...)`; background is the first opaque one up the tree. */
  color: z.string(),
  background: z.string(),
  fontSize: z.number().positive(),
  fontWeight: z.number().int().min(1).max(1000),
  fontFamily: z.string(),
})
export type LayoutBox = z.infer<typeof LayoutBox>

export const Layout = z.object({
  canvas: z.object({ width: z.number().int().positive(), height: z.number().int().positive() }),
  boxes: z.array(LayoutBox).max(1000),
})
export type Layout = z.infer<typeof Layout>

export const VerifyReport = z.object({
  outputId: z.uuid(),
  versionId: VersionId,
  /** 1-based number of this pass for the output. */
  pass: z.number().int().min(1).max(MAX_VERIFY_PASSES),
  passesLeft: z
    .number()
    .int()
    .min(0)
    .max(MAX_VERIFY_PASSES - 1),
  findings: z.array(VerifyFinding),
  errors: z.number().int().min(0),
  warnings: z.number().int().min(0),
  /** Absolute path of the contact sheet PNG, when one was made. */
  contactSheet: z.string().optional(),
})
export type VerifyReport = z.infer<typeof VerifyReport>

/** `<sessionDir>/verify/budget.json`: passes used per output since the last user message. */
export const VerifyBudget = z.record(z.uuid(), z.number().int().min(0).max(MAX_VERIFY_PASSES))
export type VerifyBudget = z.infer<typeof VerifyBudget>
