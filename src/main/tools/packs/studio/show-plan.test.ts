import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { fakeCtx } from './fakes'
import { createShowPlan } from './show-plan'

describe('studio_show_plan (spec 052)', () => {
  it('AC-6: emits a plan card, sets state.plan (not done) and returns needs-input', async () => {
    const tool = createShowPlan({
      openCard: async () => undefined,
      newId: randomUUID,
      now: () => 1,
    })
    const ctx = await fakeCtx({ plan: [{ title: 'Old', done: true }] })
    const steps = [{ title: 'Write script', detail: '3 scenes' }, { title: 'Draft render' }]
    const out = await tool.run(
      tool.input.parse({ title: 'Launch video', summary: '30 s Short', steps }),
      ctx,
    )
    expect(out.status).toBe('needs-input')
    const block = ctx.blocks[0]
    expect(block?.type).toBe('plan')
    if (block?.type === 'plan') {
      expect(block.steps).toEqual(steps)
      expect(block.decision).toBeUndefined()
    }
    expect(ctx.session.state.plan).toEqual([
      { title: 'Write script', done: false },
      { title: 'Draft render', done: false },
    ])
  })
})
