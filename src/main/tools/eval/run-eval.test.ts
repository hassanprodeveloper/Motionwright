import { describe, expect, it } from 'vitest'
import { fixtureCatalog } from '../catalog/catalog-fixture'
import { runSearchEval } from './run-eval'

describe('spec 048 search eval runner', () => {
  it('AC-37 runSearchEval reports hits, recall and misses', async () => {
    const { catalog } = fixtureCatalog([])
    const report = await runSearchEval(catalog, [
      { request: 'make a youtube thumbnail', expected: ['image_write'] },
      { request: 'zzqx', expected: ['video_create'] },
    ])
    expect(report).toMatchObject({ total: 2, hits: 1, recall: 0.5 })
    expect(report.misses).toEqual([{ request: 'zzqx', expected: ['video_create'], got: [] }])
  })

  it('AC-37 an empty case list has zero recall', async () => {
    const { catalog } = fixtureCatalog([])
    expect(await runSearchEval(catalog, [])).toEqual({ total: 0, hits: 0, recall: 0, misses: [] })
  })
})
