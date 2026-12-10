import { describe, expect, it } from 'vitest'
import { fakeCtx } from '../studio/fakes'
import { fakeToolDeps, libraryElements } from './fakes'
import { createMusic } from './music'
import { MusicPayload } from './schemas'

describe('audio_music (spec 052)', () => {
  it('AC-17: generated music queues audio.music with mood, seconds and a seed fixed for the session', async () => {
    const tool = createMusic(fakeToolDeps())
    const ctx = await fakeCtx()
    const out = await tool.run(tool.input.parse({ seconds: 30, mood: 'upbeat' }), ctx)
    await tool.run(tool.input.parse({ seconds: 30, mood: 'upbeat' }), ctx)
    expect(out.status).toBe('queued')
    const [a, b] = ctx.queued
    expect(a).toMatchObject({
      lane: 'audio',
      kind: 'audio.music',
      waitedOn: true,
      sessionId: ctx.session.id,
    })
    const pa = MusicPayload.parse(a?.payload)
    expect(pa).toMatchObject({ seconds: 30, source: { kind: 'generated', mood: 'upbeat' } })
    expect(MusicPayload.parse(b?.payload).source).toEqual(pa.source)
    const other = await fakeCtx()
    await tool.run(tool.input.parse({ seconds: 30, mood: 'upbeat' }), other)
    const seedOf = (p: unknown) => {
      const src = MusicPayload.parse(p).source
      return src.kind === 'generated' ? src.seed : -1
    }
    expect(seedOf(other.queued[0]?.payload)).not.toBe(seedOf(a?.payload))
  })

  it('AC-17: a library track must be a music element in the library, else an error and no job', async () => {
    const tool = createMusic(fakeToolDeps())
    const ctx = await fakeCtx({}, { elements: libraryElements() })
    const track = { id: 'song-1', kind: 'music' }
    await tool.run(tool.input.parse({ seconds: 40, source: 'library', track }), ctx)
    expect(MusicPayload.parse(ctx.queued[0]?.payload).source).toEqual({ kind: 'library', track })
    const out = await tool.run(
      tool.input.parse({ seconds: 40, source: 'library', track: { id: 'gone', kind: 'music' } }),
      ctx,
    )
    expect(out.status).toBe('error')
    expect(ctx.queued).toHaveLength(1)
  })
})
