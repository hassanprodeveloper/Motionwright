import { describe, expect, it } from 'vitest'
import { Recipe } from '@shared/motion-recipes'
import { pack } from './index'
import { RECIPES } from './recipes'
import { findRecipes } from './search'

const run = async (name: string, input: unknown) => {
  const t = pack.tools.find((x) => x.manifest.name === name)!
  return t.run(t.input.parse(input), {} as never)
}

describe('AC-1 recipe library', () => {
  it('every recipe parses and ids are unique', () => {
    for (const r of RECIPES) expect(() => Recipe.parse(r)).not.toThrow()
    expect(new Set(RECIPES.map((r) => r.id)).size).toBe(RECIPES.length)
  })
  it('find returns at most 5 ranked cards and nothing for gibberish', () => {
    expect(findRecipes(RECIPES, 'narrated explainer with voiceover')[0]?.id).toBe('explainer-video')
    expect(findRecipes(RECIPES, 'timing easing').length).toBeLessThanOrEqual(5)
    expect(findRecipes(RECIPES, 'zzqq')).toEqual([])
  })
  it('motion_recipes_find and motion_recipe_read work through the tool interface', async () => {
    const found = await run('motion_recipes_find', { query: 'explainer narrated' })
    expect(found).toMatchObject({ status: 'ok' })
    const read = await run('motion_recipe_read', { id: 'explainer-video' })
    expect(read).toMatchObject({ status: 'ok' })
    expect((read as { detail?: string }).detail).toContain('Workflow')
    expect(await run('motion_recipe_read', { id: 'nope' })).toMatchObject({ status: 'error' })
  })
})
