import type { CaseRow } from './cases'

/** Motion pack search cases (spec 061): the request is about a style or recipe, not the build itself. */
export const MOTION_CASES: readonly CaseRow[] = [
  ['which motion recipe fits an animated bar chart race', 'motion_recipes_find'],
  ['find a recipe for a logo reveal sting', 'motion_recipes_find'],
  ['what is the best pattern for a 3D website flyover', 'motion_recipes_find'],
  ['show me the recipe for a text message story video', 'motion_recipes_find'],
  ['open the explainer recipe so I can follow its structure', 'motion_recipe_read'],
  [
    'read the timing and easing guide before we animate',
    'motion_recipe_read',
    'motion_recipes_find',
  ],
]
