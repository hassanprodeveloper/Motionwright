import type { Recipe, RecipeCard } from '@shared/motion-recipes'

const words = (s: string): string[] => s.toLowerCase().match(/[a-z0-9]+/g) ?? []

/** Keyword score: id/title/tag hits weigh more than useWhen hits. No model. */
export function scoreRecipe(r: Recipe, query: string): number {
  const q = words(query)
  const strong = new Set([...words(r.id), ...words(r.title), ...r.tags.flatMap(words)])
  const weak = new Set(words(r.useWhen))
  return q.reduce((n, w) => n + (strong.has(w) ? 3 : 0) + (weak.has(w) ? 1 : 0), 0)
}

export const cardOf = (r: Recipe): RecipeCard => ({
  id: r.id,
  title: r.title,
  useWhen: r.useWhen,
  libs: r.libs,
})

/** Up to `limit` best cards; recipes with no hit are left out. */
export function findRecipes(all: readonly Recipe[], query: string, limit = 5): RecipeCard[] {
  return all
    .map((r) => ({ r, s: scoreRecipe(r, query) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.r.id.localeCompare(b.r.id))
    .slice(0, limit)
    .map((x) => cardOf(x.r))
}
