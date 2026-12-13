import { z } from 'zod'

/** Libraries a composition may load as local files (spec 061 S2). GSAP is always present. */
export const CompositionLib = z.enum(['three', 'lottie', 'd3', 'animejs'])
export type CompositionLib = z.infer<typeof CompositionLib>

export const RecipeGroup = z.enum([
  'craft',
  'explainer',
  'social',
  'data',
  'brand',
  'typography',
  'web3d',
  'audio',
  'batch',
  'overlay',
])
export type RecipeGroup = z.infer<typeof RecipeGroup>

/** Where a recipe's ideas come from: an iArt skill (MIT, pinned commit) or written for Motionwright. */
export const RecipeSource = z.union([
  z.object({
    kind: z.literal('iart'),
    repo: z.string().min(3),
    skill: z.string().min(2),
    commit: z.string().regex(/^[0-9a-f]{7,40}$/),
  }),
  z.object({ kind: z.literal('original') }),
])
export type RecipeSource = z.infer<typeof RecipeSource>

/** One motion recipe: craft guidance and a HyperFrames pattern for one kind of video. */
export const Recipe = z.object({
  id: z
    .string()
    .regex(/^[a-z][a-z0-9-]*$/)
    .max(40),
  title: z.string().min(3).max(60),
  group: RecipeGroup,
  /** One sentence: when to pick this recipe. Shown on the search card. */
  useWhen: z.string().min(10).max(160),
  tags: z.array(z.string().min(2)).min(2),
  libs: z.array(CompositionLib),
  source: RecipeSource,
  /** The recipe text the agent reads (Markdown). */
  body: z.string().min(200).max(9000),
})
export type Recipe = z.infer<typeof Recipe>

export const RecipeCard = Recipe.pick({ id: true, title: true, useWhen: true, libs: true })
export type RecipeCard = z.infer<typeof RecipeCard>
