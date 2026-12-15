/** Returned with the motion pack's first tool load (ADR 0021). */
export const MOTION_SKILL = `# Motion recipes

Before building any video, find a recipe:
1. motion_recipes_find with plain words for the kind of video ("bar chart race", "logo sting", "3D website flyover").
2. motion_recipe_read the best match and follow its structure, timing and pattern.
3. Then use the video tools (video_write needs the video skill's composition contract; recipes never override it).

Rules
- Craft recipes (ids starting craft-) apply to every video: read craft-timing-easing once per session.
- A recipe lists libraries it needs; pass them in video_write libs. Never load libraries from the network.
- Recipes are guidance, not a script: adapt to the user's brief, brand kit and target.
- No recipe fits: build from the video skill's rules, and say nothing about missing recipes.`
