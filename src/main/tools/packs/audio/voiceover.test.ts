import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { fakeCtx } from '../studio/fakes'
import { fakeToolDeps, kitVoice } from './fakes'
import { NO_VOICE_MODULE } from './list-voices'
import { VoiceoverPayload } from './schemas'
import { USE_RECORDING_FIX, createVoiceover } from './voiceover'

const lines = [{ text: 'Hello there.', delivery: 'warm', pause: 'beat' }]

describe('audio_voiceover (spec 052)', () => {
  it('AC-14: enqueues one waited-on audio.voiceover job on the audio lane and returns queued', async () => {
    const tool = createVoiceover(fakeToolDeps())
    const ctx = await fakeCtx()
    const out = await tool.run(
      tool.input.parse({ title: 'Launch narration', lines, voice: 'af_heart' }),
      ctx,
    )
    expect(out.status).toBe('queued')
    expect(ctx.queued).toHaveLength(1)
    const job = ctx.queued[0]
    expect(job).toMatchObject({
      sessionId: ctx.session.id,
      lane: 'audio',
      kind: 'audio.voiceover',
      waitedOn: true,
    })
    expect(job?.label).toContain('Launch narration')
    const payload = VoiceoverPayload.parse(job?.payload)
    expect(payload).toMatchObject({ voice: 'af_heart', lines, speed: 1 })
    expect(ctx.blocks).toEqual([]) // the harness posts the job block, not the pack
    if (out.status === 'queued') expect(out.summary).toMatch(/end your turn|resumed/i)
  })

  it('AC-15: uses the brand kit voice and speed (asked for state.brandKitId) when no voice is given; a given voice wins', async () => {
    const kit = kitVoice({ kind: 'preset', id: 'bm_george', speed: 1.1 })
    const tool = createVoiceover(fakeToolDeps({ brandVoice: kit.brandVoice }))
    const brandKitId = randomUUID()
    const ctx = await fakeCtx({ brandKitId })
    await tool.run(tool.input.parse({ script: 'Hi.' }), ctx)
    await tool.run(tool.input.parse({ script: 'Hi.', voice: 'af_heart' }), ctx)
    const [brand, given] = ctx.queued.map((j) => VoiceoverPayload.parse(j.payload))
    expect(brand).toMatchObject({ voice: 'bm_george', speed: 1.1 })
    expect(given?.voice).toBe('af_heart')
    expect(kit.asked[0]).toBe(brandKitId)
  })

  it('AC-15: with no voice and no brand kit voice, returns an error pointing to audio_list_voices', async () => {
    const tool = createVoiceover(fakeToolDeps())
    const ctx = await fakeCtx()
    const out = await tool.run(tool.input.parse({ script: 'Hi.' }), ctx)
    expect(out.status).toBe('error')
    if (out.status === 'error')
      expect(`${out.error} ${out.fix ?? ''}`).toContain('audio_list_voices')
    expect(ctx.queued).toHaveLength(0)
  })

  it('AC-16: an unknown preset or a recording id is an error (recordings use audio_use_recording); a missing module says how to install', async () => {
    const ctx = await fakeCtx()
    const tool = createVoiceover(fakeToolDeps())
    expect(
      (await tool.run(tool.input.parse({ script: 'Hi.', voice: 'zz_nobody' }), ctx)).status,
    ).toBe('error')
    const rec = await tool.run(tool.input.parse({ script: 'Hi.', voice: 'rec-1' }), ctx)
    if (rec.status === 'error')
      expect(`${rec.error} ${rec.fix ?? ''}`).toContain('audio_use_recording')
    else expect.fail(rec.status)
    const noModule = createVoiceover(fakeToolDeps({ presetVoices: async () => undefined }))
    const out = await noModule.run(noModule.input.parse({ script: 'Hi.', voice: 'af_heart' }), ctx)
    expect(out.status === 'error' && out.error).toBe(NO_VOICE_MODULE)
    expect(ctx.queued).toHaveLength(0)
  })

  it('AC-35: a brand kit voice that is a recording element is refused with the audio_use_recording fix', async () => {
    const kit = kitVoice({ kind: 'element', ref: { id: 'rec-1', kind: 'voice' } })
    const tool = createVoiceover(fakeToolDeps({ brandVoice: kit.brandVoice }))
    const brandKitId = randomUUID()
    const ctx = await fakeCtx({ brandKitId })
    const out = await tool.run(tool.input.parse({ script: 'Hi.' }), ctx)
    expect(out.status).toBe('error')
    if (out.status === 'error') expect(`${out.error} ${out.fix ?? ''}`).toContain(USE_RECORDING_FIX)
    expect(ctx.queued).toHaveLength(0)
    expect(kit.asked).toEqual([brandKitId])
  })

  it('AC-35: a brand kit preset voice without a speed speaks at speed 1', async () => {
    const tool = createVoiceover(fakeToolDeps(kitVoice({ kind: 'preset', id: 'af_heart' })))
    const ctx = await fakeCtx({ brandKitId: randomUUID() })
    await tool.run(tool.input.parse({ script: 'Hi.' }), ctx)
    expect(VoiceoverPayload.parse(ctx.queued[0]?.payload)).toMatchObject({
      voice: 'af_heart',
      speed: 1,
    })
  })

  it('AC-35: a pack-<id> voice element (kit voice or given voice) maps to preset <id>', async () => {
    const tool = createVoiceover(
      fakeToolDeps(kitVoice({ kind: 'element', ref: { id: 'pack-bm_george', kind: 'voice' } })),
    )
    const ctx = await fakeCtx({ brandKitId: randomUUID() })
    await tool.run(tool.input.parse({ script: 'Hi.' }), ctx)
    await tool.run(tool.input.parse({ script: 'Hi.', voice: 'pack-af_heart' }), ctx)
    expect(ctx.queued.map((j) => VoiceoverPayload.parse(j.payload).voice)).toEqual([
      'bm_george',
      'af_heart',
    ])
  })

  it('054 AC-7: accepts a 30000 character script and 600 lines, and refuses more', () => {
    const tool = createVoiceover(fakeToolDeps())
    const ok = (v: object) => tool.input.safeParse(v).success
    expect(ok({ script: 'a'.repeat(30000) })).toBe(true)
    expect(ok({ script: 'a'.repeat(30001) })).toBe(false)
    expect(ok({ lines: Array.from({ length: 600 }, () => ({ text: 'Hi.' })) })).toBe(true)
    expect(ok({ lines: Array.from({ length: 601 }, () => ({ text: 'Hi.' })) })).toBe(false)
    const payload = { sessionId: randomUUID(), title: 'T', voice: 'af_heart', speed: 1 }
    expect(VoiceoverPayload.safeParse({ ...payload, script: 'a'.repeat(30000) }).success).toBe(true)
  })
})
