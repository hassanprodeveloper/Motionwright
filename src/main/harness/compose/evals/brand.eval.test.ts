import { describe, expect, it } from 'vitest'
import type { FakeStep } from '../../../engine/fake'
import { draftKit } from '../../../verify/testing/fixtures'
import { buildKit, load, run } from './eval-kit'

describe('eval: brand kit (spec 046)', () => {
  it('create applies the kit, bearings show it next turn, and a second session reuses it', async () => {
    let kitId = ''
    const script = (_t: unknown, i: number): FakeStep[] => {
      if (i === 0) return [load('brand_create', 'brand_apply'), run('brand_create', draftKit())]
      if (i === 2) return [load('brand_apply'), run('brand_apply', { id: kitId })]
      return [{ stream: 'Done.' }]
    }
    const kit = await buildKit(script)
    const first = await kit.create('Set up my brand')
    await kit.harness.runner.idle(first)

    const [saved] = await kit.h['brand:list']()
    expect(saved).toMatchObject({ name: 'Acme' })
    kitId = saved!.id
    expect((await kit.harness.store.get(first))?.state.brandKitId).toBe(kitId)

    await kit.send(first, 'Now a poster')
    await kit.harness.runner.idle(first)
    const bearings = kit.fake.turns[1]?.bearings ?? ''
    expect(bearings).toContain('Acme')
    expect(bearings).toContain('#c2410c')
    expect(kit.fake.turns[0]?.bearings ?? '').not.toContain('#c2410c')

    const second = await kit.create('Another post in the same series')
    await kit.harness.runner.idle(second)
    expect((await kit.harness.store.get(second))?.state.brandKitId).toBe(kitId)
    await kit.send(second, 'Continue')
    await kit.harness.runner.idle(second)
    expect(kit.fake.turns.at(-1)?.bearings).toContain('#c2410c')
    expect(await kit.h['brand:list']()).toHaveLength(1)
  })
})
