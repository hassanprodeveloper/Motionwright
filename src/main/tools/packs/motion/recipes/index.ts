import { Recipe } from '@shared/motion-recipes'
import { CRAFT_RECIPES } from './craft'
import { DATA_RECIPES } from './data'
import { SOCIAL_RECIPES } from './social'

/** Every recipe, validated at import so a malformed one fails the test run, not the chat. */
export const RECIPES: readonly Recipe[] = [
  ...CRAFT_RECIPES,
  ...SOCIAL_RECIPES,
  ...DATA_RECIPES,
].map((r) => Recipe.parse(r))
