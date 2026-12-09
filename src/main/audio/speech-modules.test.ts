import { describe, expect, it } from 'vitest'
import { createSpeech } from './speech-modules'

const make = (installed: Record<string, string>) =>
  createSpeech({
    installed: async (id) => installed[id],
    script: async () => '/tools/speech.py',
    exec: async () => ({ ok: false, error: 'unused' }),
  })

describe('speech modules', () => {
  it('offers no transcriber until the runtime and the model are installed', async () => {
    expect(await make({}).transcriber()).toBeUndefined()
    expect(await make({ 'speech-runtime': '/py' }).transcriber()).toBeUndefined()
    expect(await make({ 'whisper-small-en': '/w/model.bin' }).transcriber()).toBeUndefined()
    const t = make({ 'speech-runtime': '/py', 'whisper-small-en': '/w/model.bin' })
    expect((await t.transcriber())?.name).toBe('faster-whisper')
  })
})
