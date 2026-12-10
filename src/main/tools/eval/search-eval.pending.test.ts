import { describe, expect, it } from 'vitest'
import { createCatalog } from '../catalog'
import { fakeChecker } from '../catalog/fakes'
import { createRegistry, loadDefaultPacks } from '../registry'
import { EVAL_CASES } from './cases'
import { SEARCH_EVAL_TARGET, runSearchEval } from './run-eval'

describe('spec 048 search eval on the real packs (Phase 2 gate)', () => {
  it(`AC-37 the real catalog finds the expected tool in the top 5 for ≥ ${SEARCH_EVAL_TARGET * 100} % of cases`, async () => {
    const registry = createRegistry(loadDefaultPacks())
    const catalog = createCatalog({ registry, requirements: fakeChecker() })
    const report = await runSearchEval(catalog, EVAL_CASES)
    expect(report.misses.slice(0, 20)).toBeDefined()
    expect(report.recall).toBeGreaterThanOrEqual(SEARCH_EVAL_TARGET)
  })
})
