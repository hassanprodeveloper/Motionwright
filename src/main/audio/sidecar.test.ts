import { describe, expect, it } from 'vitest'
import { createKokoroVoice, createWhisperTranscriber } from './sidecar'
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

describe('KokoroVoice', () => {
  it('plans the delivery in code and sends the units to the sidecar as JSON', async () => {
    calls.length = 0
    const voice = createKokoroVoice({
      ...deps(
        exec({
          ok: true,
          stdout: JSON.stringify({
            seconds: 4.2,
            units: [
              { start: 0, end: 1.5 },
              { start: 1.8, end: 4.2 },
            ],
          }),
        }),
      ),
      modelDir: async () => '/models/kokoro',
    })
    const r = await voice.speak({
      text: 'It is fine. Go on.',
      voiceId: 'af_heart',
      speed: 1.1,
      outFile: '/o/n.wav',
    })
    expect(r).toEqual({
      file: '/o/n.wav',
      seconds: 4.2,
      sentences: [
        { text: "It's fine.", start: 0, end: 1.5 },
        { text: 'Go on.', start: 1.8, end: 4.2 },
      ],
    })
    expect(calls[0]?.file).toBe('/py/bin/python3')
    expect(calls[0]?.args).toEqual(['-I', '/tools/speech.py', 'speak'])
    const sent = calls[0]?.input as {
      modelDir: string
      voice: string
      out: string
      units: object[]
    }
    expect([sent.modelDir, sent.voice, sent.out]).toEqual([
      '/models/kokoro',
      'af_heart',
      '/o/n.wav',
    ])
    expect(sent.units).toHaveLength(2)
    expect(sent.units[0]).toMatchObject({ text: "It's fine.", pauseAfter: expect.any(Number) })
  })

  it('merges the clause units of one line into one sentence span', async () => {
    const voice = createKokoroVoice({
      ...deps(
        exec({
          ok: true,
          stdout: JSON.stringify({
            seconds: 5,
            units: [
              { start: 0, end: 2 },
              { start: 2.2, end: 5 },
            ],
          }),
        }),
      ),
      modelDir: async () => '/m',
    })
    const line =
      'Teams that switch to Aurora tell us they spend less time in meetings, and they ship faster than ever before.'
    const r = await voice.speak({
      text: line,
      lines: [{ text: line }],
      voiceId: 'af_heart',
      speed: 1,
      outFile: '/o.wav',
    })
    expect(r.sentences).toEqual([{ text: line, start: 0, end: 5 }])
  })

  it('turns a sidecar failure into a plain error', async () => {
    const voice = createKokoroVoice({
      ...deps(exec({ ok: false, error: 'ValueError: boom' })),
      modelDir: async () => '/m',
    })
    await expect(
      voice.speak({ text: 'Hi.', voiceId: 'af_heart', speed: 1, outFile: '/o.wav' }),
    ).rejects.toThrow(/could not speak.*boom/i)
    await expect(
      voice.speak({ text: ' ', voiceId: 'af_heart', speed: 1, outFile: '/o.wav' }),
    ).rejects.toThrow(/no words/i)
  })

  it('rejects an answer that is not the expected shape', async () => {
    const voice = createKokoroVoice({
      ...deps(exec({ ok: true, stdout: '{"nope":1}' })),
      modelDir: async () => '/m',
    })
    await expect(
      voice.speak({ text: 'Hi.', voiceId: 'af_heart', speed: 1, outFile: '/o.wav' }),
    ).rejects.toThrow(/unexpected answer/i)
  })

  it('refuses a voice id that is not a preset (no cloning, ADR 0007)', async () => {
    const voice = createKokoroVoice({
      ...deps(exec({ ok: true, stdout: '{}' })),
      modelDir: async () => '/m',
    })
    await expect(
      voice.speak({ text: 'Hi.', voiceId: '../evil', speed: 1, outFile: '/o.wav' }),
    ).rejects.toThrow(/preset voice/i)
  })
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
