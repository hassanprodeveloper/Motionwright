import { describe, expect, it } from 'vitest'
import { collect, request, runRendererContract } from './contract-suite'
import { createFakeRenderer } from './fake'

runRendererContract('FakeRenderer', {
  normal: () => createFakeRenderer([{ progress: 0.3 }, { progress: 0.9 }]),
  hanging: () => createFakeRenderer([{ hang: true }]),
  failing: () => createFakeRenderer([{ progress: 0.1 }, { fail: 'boom' }]),
})

describe('FakeRenderer', () => {
  it('can script by stage', async () => {
    const r = createFakeRenderer((stage) => (stage === 'draft' ? [{ fail: 'x' }] : []))
    expect((await collect(r, await request())).at(-1)?.type).toBe('error')
  })
})
