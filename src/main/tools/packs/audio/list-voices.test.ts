import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { fakeCtx } from '../studio/fakes'
import { OWN_ID, fakeToolDeps, kitVoice, libraryElements } from './fakes'
import { NO_VOICE_MODULE, RECORDINGS_HEADING, createListVoices } from './list-voices'

const text = async (
  tool: ReturnType<typeof createListVoices>,
  raw: unknown,
  ctx?: Awaited<ReturnType<typeof fakeCtx>>,
) => {
  const out = await tool.run(
    tool.input.parse(raw),
    ctx ?? (await fakeCtx({}, { elements: libraryElements() })),
  )
  if (out.status !== 'ok') throw new Error(`expected ok, got ${out.status}`)
  return out.summary
}

describe('audio_list_voices (spec 052, 058)', () => {
  it('AC-1: lists sample voices, own voices, recordings for audio_use_recording, and No voiceover', async () => {
    const all = await text(createListVoices(fakeToolDeps()), {})
    expect(all).toContain('pack-af_heart')
    expect(all).toContain(`own-${OWN_ID}`)
    expect(all).toContain('My voice')
    expect(all).toContain('My narration')
    expect(all).toContain('audio_use_recording')
    expect(all).not.toContain('Intro song')
    expect(all).toMatch(/several minutes/i)
    expect(all).toMatch(/no voiceover/i)
    const voices = await text(createListVoices(fakeToolDeps()), { kind: 'voice' })
    expect(voices).not.toContain('My narration')
    expect(voices).toContain(`own-${OWN_ID}`)
  })

  it('AC-22: marks the brand kit voice as the default', async () => {
    const kit = kitVoice({ kind: 'element', ref: { id: 'pack-af_heart', kind: 'voice' } })
    const tool = createListVoices(fakeToolDeps({ brandVoice: kit.brandVoice }))
    const brandKitId = randomUUID()
    const ctx = await fakeCtx({ brandKitId }, { elements: libraryElements() })
    expect(await text(tool, {}, ctx)).toMatch(/pack-af_heart.*brand kit/i)
    expect(kit.asked).toEqual([brandKitId])
  })

  it('AC-4: a brand kit voice that was a removed preset says Voice no longer available', async () => {
    const kit = kitVoice({ kind: 'preset', id: 'bm_george' })
    const tool = createListVoices(fakeToolDeps({ brandVoice: kit.brandVoice }))
    const ctx = await fakeCtx({ brandKitId: randomUUID() }, { elements: libraryElements() })
    expect(await text(tool, {}, ctx)).toMatch(/Voice no longer available.*bm_george/)
  })

  it('AC-5: without the voice pack or engine says how to install them and still lists recordings', async () => {
    const tool = createListVoices(fakeToolDeps({ engineBlocker: async () => NO_VOICE_MODULE }))
    const ctx = await fakeCtx(
      {},
      { elements: libraryElements().filter((e) => e.source !== 'pack') },
    )
    const out = await text(tool, {}, ctx)
    expect(out).toContain(NO_VOICE_MODULE)
    expect(out).toContain('My narration')
  })

  it('AC-36: voice-pack samples (source pack) are never listed as recordings', async () => {
    const all = await text(createListVoices(fakeToolDeps()), {})
    const [voices, recordings] = all.split(RECORDINGS_HEADING)
    expect(voices).toContain('pack-af_heart')
    expect(recordings ?? '').not.toContain('Heart sample')
    expect(recordings ?? '').toContain('My narration')
    expect(await text(createListVoices(fakeToolDeps()), { kind: 'recording' })).not.toContain(
      'Heart sample',
    )
  })
})
