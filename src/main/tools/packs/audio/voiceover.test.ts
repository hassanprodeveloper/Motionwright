import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { fakeCtx } from '../studio/fakes'
import type { BrandVoice } from '@shared/brand-voice'
import { ownVoiceRef } from '@shared/voices'
import { OWN_ID, fakeToolDeps, kitVoice, libraryElements } from './fakes'
import { NO_VOICE_MODULE } from './list-voices'
import { VoiceoverPayload } from './schemas'
import { USE_RECORDING_FIX, createVoiceover } from './voiceover'

const lines = [{ text: 'Hello there.', delivery: 'warm', pause: 'beat' }]

const SAMPLE = 'pack-af_heart' // the fake library's voice-pack sample
const OWN = ownVoiceRef(OWN_ID)
const withSamples = () => fakeCtx({}, { elements: libraryElements() })
const withKit = (voice: BrandVoice) => {
  const kit = kitVoice(voice)
  return { kit, tool: createVoiceover(fakeToolDeps({ brandVoice: kit.brandVoice })) }
}
const errorText = (out: { status: string; error?: string; fix?: string }) =>
  `${out.error ?? ''} ${out.fix ?? ''}`

describe('audio_voiceover (spec 052, 058)', () => {
  it('AC-14: enqueues one waited-on audio.voiceover job on the audio lane and returns queued', async () => {
    const tool = createVoiceover(fakeToolDeps())
    const ctx = await withSamples()
    const out = await tool.run(
      tool.input.parse({ title: 'Launch narration', lines, voice: SAMPLE }),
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
    expect(VoiceoverPayload.parse(job?.payload)).toMatchObject({ voice: SAMPLE, lines, speed: 1 })
    expect(ctx.blocks).toEqual([]) // the harness posts the job block, not the pack
    if (out.status === 'queued') expect(out.summary).toMatch(/several minutes.*end your turn/i)
  })

  it('AC-6: speaks in an own voice the user added, and refuses an own voice that is gone', async () => {
    const tool = createVoiceover(fakeToolDeps())
    const ctx = await withSamples()
    expect((await tool.run(tool.input.parse({ script: 'Hi.', voice: OWN }), ctx)).status).toBe(
      'queued',
    )
    expect(VoiceoverPayload.parse(ctx.queued[0]?.payload).voice).toBe(OWN)
    const gone = await tool.run(
      tool.input.parse({ script: 'Hi.', voice: 'own-aaaaaaaa-5a4d-4e6f-9a7b-1c2d3e4f5a6b' }),
      ctx,
    )
    expect(gone.status).toBe('error')
  })

  it('AC-15: uses the brand kit voice when no voice is given; a given voice wins', async () => {
    const { kit, tool } = withKit({ kind: 'element', ref: { id: OWN, kind: 'voice' } })
    const brandKitId = randomUUID()
    const ctx = await fakeCtx({ brandKitId }, { elements: libraryElements() })
    await tool.run(tool.input.parse({ script: 'Hi.' }), ctx)
    await tool.run(tool.input.parse({ script: 'Hi.', voice: SAMPLE }), ctx)
    const [brand, given] = ctx.queued.map((j) => VoiceoverPayload.parse(j.payload))
    expect(brand?.voice).toBe(OWN)
    expect(given?.voice).toBe(SAMPLE)
    expect(kit.asked[0]).toBe(brandKitId)
  })

  it('AC-15: with no voice and no brand kit voice, returns an error pointing to audio_list_voices', async () => {
    const tool = createVoiceover(fakeToolDeps())
    const ctx = await withSamples()
    const out = await tool.run(tool.input.parse({ script: 'Hi.' }), ctx)
    expect(out.status).toBe('error')
    if (out.status === 'error') expect(errorText(out)).toContain('audio_list_voices')
    expect(ctx.queued).toHaveLength(0)
  })

  it('AC-4: a removed preset voice, in the call or in the brand kit, says Voice no longer available', async () => {
    const ctx = await fakeCtx({ brandKitId: randomUUID() }, { elements: libraryElements() })
    const plain = createVoiceover(fakeToolDeps())
    const given = await plain.run(plain.input.parse({ script: 'Hi.', voice: 'af_heart' }), ctx)
    expect(given.status === 'error' && given.error).toMatch(/Voice no longer available/)
    for (const voice of [
      { kind: 'preset', id: 'bm_george', speed: 1.1 },
      { kind: 'element', ref: { id: 'bm_george', kind: 'voice' } },
    ] as const) {
      const { tool } = withKit(voice)
      const out = await tool.run(tool.input.parse({ script: 'Hi.' }), ctx)
      expect(out.status === 'error' && out.error).toMatch(/Voice no longer available/)
      if (out.status === 'error') expect(errorText(out)).toContain('audio_list_voices')
    }
    expect(ctx.queued).toHaveLength(0)
  })

  it('AC-16: a recording id is an error (recordings use audio_use_recording); a missing sample or engine says how to fix it', async () => {
    const ctx = await withSamples()
    const tool = createVoiceover(fakeToolDeps())
    const rec = await tool.run(tool.input.parse({ script: 'Hi.', voice: 'rec-1' }), ctx)
    if (rec.status === 'error') expect(errorText(rec)).toContain('audio_use_recording')
    else expect.fail(rec.status)
    const noPack = await tool.run(
      tool.input.parse({ script: 'Hi.', voice: SAMPLE }),
      await fakeCtx(),
    )
    expect(noPack.status === 'error' && errorText(noPack)).toMatch(/voice pack/)
    const noEngine = createVoiceover(fakeToolDeps({ engineBlocker: async () => NO_VOICE_MODULE }))
    const out = await noEngine.run(noEngine.input.parse({ script: 'Hi.', voice: SAMPLE }), ctx)
    expect(out.status === 'error' && out.error).toBe(NO_VOICE_MODULE)
    expect(ctx.queued).toHaveLength(0)
  })

  it('AC-35: a brand kit voice that is a recording element is refused with the audio_use_recording fix', async () => {
    const { kit, tool } = withKit({ kind: 'element', ref: { id: 'rec-1', kind: 'voice' } })
    const brandKitId = randomUUID()
    const ctx = await fakeCtx({ brandKitId })
    const out = await tool.run(tool.input.parse({ script: 'Hi.' }), ctx)
    expect(out.status).toBe('error')
    if (out.status === 'error') expect(errorText(out)).toContain(USE_RECORDING_FIX)
    expect(ctx.queued).toHaveLength(0)
    expect(kit.asked).toEqual([brandKitId])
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
