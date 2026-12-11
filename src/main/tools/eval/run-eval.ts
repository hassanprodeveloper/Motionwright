import type { ToolCatalog } from '../catalog'

/** Required share of cases whose expected tool is in the top 5 (ADR 0021). */
export const SEARCH_EVAL_TARGET = 0.9
export const SEARCH_EVAL_K = 5

export type EvalMiss = { request: string; expected: readonly string[]; got: string[] }
export type EvalReport = { total: number; hits: number; recall: number; misses: EvalMiss[] }

/**
 * Runs every case through `catalog.find(request, { loaded: [], limit: k })`; a case hits when any of
 * its expected names is among the cards. Deterministic, no model.
 */
export async function runSearchEval(
  catalog: ToolCatalog,
  cases: readonly { request: string; expected: readonly string[] }[],
  k = SEARCH_EVAL_K,
): Promise<EvalReport> {
  const misses: EvalMiss[] = []
  for (const c of cases) {
    const got = (await catalog.find(c.request, { loaded: [], limit: k })).map((card) => card.name)
    if (!c.expected.some((n) => got.includes(n)))
      misses.push({ request: c.request, expected: c.expected, got })
  }
  const total = cases.length
  const hits = total - misses.length
  return { total, hits, recall: total === 0 ? 0 : hits / total, misses }
}
