import { notImplemented } from '../../harness/not-implemented'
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
  void catalog
  void cases
  void k
  return notImplemented('runSearchEval')
}
