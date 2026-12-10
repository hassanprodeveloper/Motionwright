import { describe, expect, it } from 'vitest'
import { createCatalog } from '../catalog'
import { fixtureCatalog } from '../catalog/catalog-fixture'
import { fakeChecker } from '../catalog/fakes'
import { createRegistry, loadDefaultPacks } from '../registry'
import { EVAL_CASES } from './cases'
import { SEARCH_EVAL_TARGET, runSearchEval } from './run-eval'

describe('spec 048 search eval', () => {
  it('AC-37 runSearchEval reports hits, recall and misses', async () => {
    const { catalog } = fixtureCatalog([])
    const report = await runSearchEval(catalog, [
      { request: 'make a youtube thumbnail', expected: ['image_write'] },
      { request: 'zzqx', expected: ['video_create'] },
    ])
    expect(report).toMatchObject({ total: 2, hits: 1, recall: 0.5 })
    expect(report.misses).toEqual([{ request: 'zzqx', expected: ['video_create'], got: [] }])
  })

  it(`AC-37 the real catalog finds the expected tool in the top 5 for ≥ ${SEARCH_EVAL_TARGET * 100} % of cases`, async () => {
    const registry = createRegistry(loadDefaultPacks())
    const catalog = createCatalog({ registry, requirements: fakeChecker() })
    const report = await runSearchEval(catalog, EVAL_CASES)
    expect(report.misses.slice(0, 20)).toBeDefined()
    expect(report.recall).toBeGreaterThanOrEqual(SEARCH_EVAL_TARGET)
  })
})
