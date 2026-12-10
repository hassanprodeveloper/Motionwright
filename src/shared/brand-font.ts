import { z } from 'zod'

/** Fonts the user adds in the brand chat (spec 048, task 6). The file stays on the computer; the model sees family and category only. */

export const FontRole = z.enum(['heading', 'body', 'both'])
export type FontRole = z.infer<typeof FontRole>

export const FontCategory = z.enum([
  'sans-serif',
  'serif',
  'monospace',
  'script',
  'display',
  'unknown',
])
export type FontCategory = z.infer<typeof FontCategory>

/** What code reads from the file (fontkit). Never typed by the model. */
export const FontInfo = z.object({
  family: z.string().trim().min(1).max(60),
  category: FontCategory,
  /** A variable font keeps one file for every weight. */
  variable: z.boolean(),
})
export type FontInfo = z.infer<typeof FontInfo>

/** Candidate id of the uploaded file behind each role of the draft. */
export const FontFiles = z.object({ heading: z.string().optional(), body: z.string().optional() })
export type FontFiles = z.infer<typeof FontFiles>

/** use_font: the model names a candidate and a role; code writes the draft. No path, no family. */
export const UseFontInput = z.object({ candidateId: z.string().min(1), role: FontRole })
export type UseFontInput = z.infer<typeof UseFontInput>

/** The question order: which role the file most likely suits, by its category. */
export const recommendedRole = (category: FontCategory): FontRole =>
  category === 'display' || category === 'script' ? 'heading' : 'body'
