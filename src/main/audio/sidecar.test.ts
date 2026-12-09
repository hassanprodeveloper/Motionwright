import { describe, expect, it } from 'vitest'
import { createWhisperTranscriber } from './sidecar'
import type { Exec } from './sidecar'

const calls: { file: string; args: string[]; input: unknown }[] = []
const exec =
  (reply: { ok: true; stdout: string } | { ok: false; error: string }): Exec =>
  async (file, args, input) => {
    calls.push({ file, args, input: JSON.parse(input) })
    return reply
  }

const deps = (e: Exec) => ({
  python: async () => '/py/bin/python3',
  script: '/tools/speech.py',
  exec: e,
})

describe('WhisperTranscriber', () => {
  it('sends the audio path and returns the words', async () => {
    calls.length = 0
    const t = createWhisperTranscriber({
      ...deps(
        exec({ ok: true, stdout: JSON.stringify({ words: [{ text: 'Hi', start: 0, end: 0.4 }] }) }),
      ),
      modelDir: async () => '/models/whisper',
    })
    expect(await t.transcribe('/a/n.wav')).toEqual([{ text: 'Hi', start: 0, end: 0.4 }])
    expect(calls[0]?.args).toEqual(['-I', '/tools/speech.py', 'transcribe'])
    expect(calls[0]?.input).toEqual({ modelDir: '/models/whisper', audio: '/a/n.wav' })
  })

  it('says which part failed', async () => {
    const t = createWhisperTranscriber({
      ...deps(exec({ ok: false, error: 'FileNotFoundError: x' })),
      modelDir: async () => '/m',
    })
    await expect(t.transcribe('/missing.wav')).rejects.toThrow(/could not transcribe/i)
  })
})
