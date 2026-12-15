import { z } from 'zod'
import { ToolManifest } from '@shared/tools/manifest'
import type { Recipe } from '@shared/motion-recipes'
import { defineTool } from '../../types'
import { findRecipes } from './search'

const base = { pack: 'motion', version: '1.0.0', core: false, risk: 'local' } as const

export const findManifest = ToolManifest.parse({
  ...base,
  name: 'motion_recipes_find',
  label: 'Looking up motion recipes',
  summary:
    'Find motion recipes (craft guides and patterns) for a kind of video: charts, logo sting, 3D flyover, UI morph, captions, ads.',
  description:
    'Searches the built-in motion recipe library by plain words and returns up to 5 cards (id, title, when to use, libraries needed). Call it before building any video, then read the best match with motion_recipe_read.',
  keywords: [
    'recipe',
    'motion',
    'template',
    'how to',
    'style',
    'chart',
    'logo',
    'explainer',
    'kinetic',
    'flyover',
  ],
  examples: [
    'animated bar chart race of my numbers',
    'logo reveal sting',
    'text message story video',
    'a 3D website flyover',
  ],
})

export const readManifest = ToolManifest.parse({
  ...base,
  name: 'motion_recipe_read',
  label: 'Reading a motion recipe',
  summary:
    'Read one motion recipe by id: the craft rules, structure and HyperFrames pattern for that kind of video.',
  description:
    'Returns the full recipe text for an id from motion_recipes_find. Follow its structure and timing, keep to the composition contract in the video skill, and load the libraries it lists through video_write `libs`.',
  keywords: ['recipe', 'read', 'guide', 'pattern', 'motion'],
  examples: ['read the explainer recipe', 'open the chart animation recipe'],
})

export function createMotionTools(recipes: readonly Recipe[]) {
  const find = defineTool({
    manifest: findManifest,
    input: z.object({ query: z.string().trim().min(2).max(200) }),
    run: async ({ query }) => {
      const cards = findRecipes(recipes, query)
      if (cards.length === 0)
        return {
          status: 'ok',
          summary: `No recipe matches "${query}". Try other words, or build from the video skill's rules.`,
          handles: [],
        }
      const lines = cards.map(
        (c) =>
          `- ${c.id}: ${c.title} - ${c.useWhen}${c.libs.length ? ` (libs: ${c.libs.join(', ')})` : ''}`,
      )
      return { status: 'ok', summary: lines.join('\n'), handles: [] }
    },
  })
  const read = defineTool({
    manifest: readManifest,
    input: z.object({ id: z.string().trim().min(2).max(40) }),
    run: async ({ id }) => {
      const r = recipes.find((x) => x.id === id)
      if (!r)
        return {
          status: 'error',
          error: `No recipe "${id}".`,
          fix: 'Call motion_recipes_find and use an id from its list.',
        }
      return {
        status: 'ok',
        summary: `Recipe: ${r.title}. Follow it below.`,
        detail: `# ${r.title}\n\n${r.body}`,
        handles: [],
      }
    },
  })
  return [find, read]
}
