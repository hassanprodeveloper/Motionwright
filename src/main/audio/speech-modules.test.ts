import { describe, expect, it } from 'vitest'
import { createSpeech } from './speech-modules'

const make = (installed: Record<string, string>) =>
  createSpeech({
    installed: async (id) => installed[id],
    script: async () => '/tools/speech.py',
    exec: async () => ({ ok: false, error: 'unused' }),
  })

describe('speech modules', () => {
  it('offers no voice and no transcriber until their modules are installed', async () => {
    const s = make({})
    expect(await s.voice()).toBeUndefined()
    expect(await s.transcriber()).toBeUndefined()
  })

  it('needs the runtime and the voice files for a voice, the runtime and the model for a transcriber', async () => {
    expect(await make({ 'speech-runtime': '/py' }).voice()).toBeUndefined()
    expect(await make({ 'kokoro-voices': '/m/voices-v1.0.bin' }).voice()).toBeUndefined()
    const both = make({ 'speech-runtime': '/py', 'kokoro-voices': '/m/voices-v1.0.bin' })
    expect((await both.voice())?.name).toBe('kokoro')
    expect(await both.transcriber()).toBeUndefined()
    const t = make({ 'speech-runtime': '/py', 'whisper-small-en': '/w/model.bin' })
    expect((await t.transcriber())?.name).toBe('faster-whisper')
    expect(await t.voice()).toBeUndefined()
  })
})
