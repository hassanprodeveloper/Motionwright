import { describe, expect, it } from 'vitest'
import { updateBrief } from './brief'
import { fakeCtx } from './fakes'

const run = async (ctx: Awaited<ReturnType<typeof fakeCtx>>, raw: unknown) =>
  updateBrief.run(updateBrief.input.parse(raw), ctx)

describe('studio_update_brief (spec 052)', () => {
  it('AC-7: writes the given slots as "Label: value" lines in slot order', async () => {
    const ctx = await fakeCtx()
    const out = await run(ctx, {
      tone: 'Playful',
      goal: 'Announce the launch',
      destination: 'youtube-short',
    })
    expect(out.status).toBe('ok')
    expect(ctx.session.state.brief).toBe(
      'Goal: Announce the launch\nDestination: youtube-short\nTone: Playful',
    )
  })

  it('AC-7: merges by default, clears a slot with an empty string, and starts over with replace', async () => {
    const ctx = await fakeCtx({ brief: 'Goal: Launch\nAudience: Bakers\nTone: Calm' })
    await run(ctx, { tone: 'Playful', audience: '' })
    expect(ctx.session.state.brief).toBe('Goal: Launch\nTone: Playful')
    await run(ctx, { goal: 'Recruit', replace: true })
    expect(ctx.session.state.brief).toBe('Goal: Recruit')
  })

  it('AC-7: refuses a brief over 4000 characters and keeps the old one', async () => {
    const ctx = await fakeCtx({ brief: 'Goal: Launch' })
    for (const key of ['goal', 'audience', 'destination', 'length', 'tone', 'mustInclude', 'avoid'])
      await run(ctx, { [key]: 'x'.repeat(400) })
    const before = ctx.session.state.brief
    const out = await run(ctx, { other: 'y'.repeat(1500) })
    expect(out.status).toBe('error')
    expect(ctx.session.state.brief).toBe(before)
    expect(before.length).toBeLessThanOrEqual(4000)
  })

  it('AC-7: two slot updates at the same time both stay', async () => {
    const ctx = await fakeCtx({ brief: 'Goal: Launch' })
    await Promise.all([run(ctx, { tone: 'Playful' }), run(ctx, { audience: 'Bakers' })])
    expect(ctx.session.state.brief).toBe('Goal: Launch\nAudience: Bakers\nTone: Playful')
  })
})
