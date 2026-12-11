import { describe, expect, it } from 'vitest'
import { fakeCtx } from './fakes'
import { updatePlan } from './plan'

const plan = [
  { title: 'Script', done: false },
  { title: 'Draft', done: false },
  { title: 'Final', done: false },
]
const run = async (ctx: Awaited<ReturnType<typeof fakeCtx>>, raw: unknown) =>
  updatePlan.run(updatePlan.input.parse(raw), ctx)

describe('studio_update_plan (spec 052)', () => {
  it('AC-9: marks steps done and undone by index and reports progress', async () => {
    const ctx = await fakeCtx({ plan })
    const out = await run(ctx, { done: [0, 1] })
    expect(ctx.session.state.plan.map((s) => s.done)).toEqual([true, true, false])
    if (out.status === 'ok') expect(out.summary).toMatch(/2 of 3/)
    else expect.fail(out.status)
    await run(ctx, { undone: [1] })
    expect(ctx.session.state.plan.map((s) => s.done)).toEqual([true, false, false])
  })

  it('AC-9: replaces the plan with new steps, none done', async () => {
    const ctx = await fakeCtx({ plan })
    await run(ctx, { steps: ['Storyboard', 'Render'] })
    expect(ctx.session.state.plan).toEqual([
      { title: 'Storyboard', done: false },
      { title: 'Render', done: false },
    ])
  })

  it('AC-9: an index past the plan, or no plan at all, is an error with a fix and changes nothing', async () => {
    const ctx = await fakeCtx({ plan })
    const out = await run(ctx, { done: [5] })
    expect(out.status).toBe('error')
    if (out.status === 'error') expect(out.fix).toBeTruthy()
    expect(ctx.session.state.plan).toEqual(plan)
    expect((await run(await fakeCtx(), { done: [0] })).status).toBe('error')
  })

  it('AC-9: two steps ticked at the same time both stay done', async () => {
    const ctx = await fakeCtx({ plan })
    await Promise.all([run(ctx, { done: [0] }), run(ctx, { done: [2] })])
    expect(ctx.session.state.plan.map((s) => s.done)).toEqual([true, false, true])
  })
})
