import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { fakeCtx } from '../studio/fakes'
import { fakeToolDeps, kitVoice, libraryElements } from './fakes'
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

describe('audio_list_voices (spec 052)', () => {
  it('AC-22: lists presets with language, library recordings for audio_use_recording, and No voiceover', async () => {
    const all = await text(createListVoices(fakeToolDeps()), {})
    expect(all).toContain('af_heart')
    expect(all).toContain('en-GB')
    expect(all).toContain('My narration')
    expect(all).toContain('audio_use_recording')
    expect(all).not.toContain('Intro song')
    expect(all).toMatch(/no voiceover/i)
    expect(await text(createListVoices(fakeToolDeps()), { kind: 'preset' })).not.toContain(
      'My narration',
    )
  })

  it('AC-22: marks the brand kit voice as the default', async () => {
    const kit = kitVoice({ kind: 'preset', id: 'bm_george', speed: 1 })
    const tool = createListVoices(fakeToolDeps({ brandVoice: kit.brandVoice }))
    const brandKitId = randomUUID()
    const ctx = await fakeCtx({ brandKitId }, { elements: libraryElements() })
    expect(await text(tool, {}, ctx)).toMatch(/bm_george.*brand kit/i)
    expect(kit.asked).toEqual([brandKitId])
  })

  it('AC-22: without the voice module says how to install it and still lists recordings', async () => {
    const out = await text(
      createListVoices(fakeToolDeps({ presetVoices: async () => undefined })),
      {},
    )
    expect(out).toContain(NO_VOICE_MODULE)
    expect(out).toContain('My narration')
  })

  it('AC-36: voice-pack samples (source pack) are listed with the presets, never as recordings', async () => {
    const all = await text(createListVoices(fakeToolDeps()), {})
    const [presets, recordings] = all.split(RECORDINGS_HEADING)
    expect(presets).toContain('pack-af_heart')
    expect(recordings ?? '').not.toContain('Heart sample')
    expect(recordings ?? '').toContain('My narration')
    const onlyRecordings = await text(createListVoices(fakeToolDeps()), { kind: 'recording' })
    expect(onlyRecordings).not.toContain('Heart sample')
  })
})
