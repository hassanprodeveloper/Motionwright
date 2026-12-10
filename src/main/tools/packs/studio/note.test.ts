import { describe, expect, it } from 'vitest'
import { fakeCtx } from './fakes'
import { NOTES_MAX, note } from './note'

const add = async (ctx: Awaited<ReturnType<typeof fakeCtx>>, text: string) =>
  note.run(note.input.parse({ text }), ctx)

describe('studio_note (spec 052)', () => {
  it('AC-8: appends a trimmed note, newest last, and returns ok', async () => {
    const ctx = await fakeCtx({ notes: ['first'] })
    const out = await add(ctx, '  no red in any video  ')
    expect(out.status).toBe('ok')
    expect(ctx.session.state.notes).toEqual(['first', 'no red in any video'])
  })

  it('AC-8: ignores an exact repeat', async () => {
    const ctx = await fakeCtx({ notes: ['logo bottom right'] })
    expect((await add(ctx, 'logo bottom right')).status).toBe('ok')
    expect(ctx.session.state.notes).toEqual(['logo bottom right'])
  })

  it('AC-8: drops the oldest note once 50 are kept', async () => {
    const full = Array.from({ length: NOTES_MAX }, (_, i) => `note ${i}`)
    const ctx = await fakeCtx({ notes: full })
    await add(ctx, 'newest')
    expect(ctx.session.state.notes).toHaveLength(NOTES_MAX)
    expect(ctx.session.state.notes[0]).toBe('note 1')
    expect(ctx.session.state.notes.at(-1)).toBe('newest')
  })

  it('AC-8: two notes added at the same time both stay (function-form update under the session lock)', async () => {
    const ctx = await fakeCtx({ notes: ['first'] })
    await Promise.all([add(ctx, 'no red'), add(ctx, 'logo bottom right')])
    expect([...ctx.session.state.notes].sort()).toEqual(['first', 'logo bottom right', 'no red'])
  })
})
