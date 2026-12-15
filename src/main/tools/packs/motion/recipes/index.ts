import { Recipe } from '@shared/motion-recipes'
import { CRAFT_RECIPES } from './craft'
import { DATA_RECIPES } from './data'
import { SOCIAL_RECIPES } from './social'
import { SOUNDTRACK_RECIPE } from './audio-soundtrack'
import { BROLL_RECIPE } from './overlay-broll'

/** Every recipe, validated at import so a malformed one fails the test run, not the chat. */
export const RECIPES: readonly Recipe[] = [
  ...CRAFT_RECIPES,
  ...SOCIAL_RECIPES,
  ...DATA_RECIPES,
  BROLL_RECIPE,
  SOUNDTRACK_RECIPE,
].map((r) => Recipe.parse(r))
