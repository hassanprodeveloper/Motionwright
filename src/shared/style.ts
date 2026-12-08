import { z } from 'zod'

const colour = z.string().regex(/^#[0-9a-fA-F]{6}$/)

/** Three colours the start form draws as a strip, so the user sees the style without rendering anything. */
export const Swatch = z.tuple([colour, colour, colour])
export type Swatch = z.infer<typeof Swatch>

/** `resources/styles/<id>/pack.json`. The guidance text lives beside it in `guide.md`. */
export const StylePack = z.object({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  name: z.string().min(1),
  description: z.string().min(1),
  swatch: Swatch,
  licence: z.string().min(1),
  source: z.string().min(1),
})
export type StylePack = z.infer<typeof StylePack>

/** Longest guide that is added to the agent's context. */
export const MAX_GUIDE_CHARS = 3000
