// Adapted from Orca src/main/speech/openai-transcription-client.test.ts (MIT, © 2026 Lovecast Inc.).
import { describe, expect, it } from 'vitest'
import { sanitizeErrorMessage, type CloudTarget, type FetchLike } from './http'
import { OpenAiTranscriptionSession } from './session'

describe('sanitizeErrorMessage', () => {
  it('does not expose the invalid OpenAI API key echoed by the provider', () => {
    expect(
      sanitizeErrorMessage(
        'Incorrect API key provided: fsdfdsfsdf. You can find your API key at https://platform.openai.com/account/api-keys.',
      ),
    ).toBe('Incorrect OpenAI API key provided.')
  })

  it('redacts API keys and bearer tokens from other provider errors', () => {
    expect(
      sanitizeErrorMessage(
        'Request failed for sk-testSecret123 with Authorization: Bearer token-value_123',
      ),
    ).toBe('Request failed for [redacted] with Authorization: Bearer [redacted]')
  })
})

const openAi: CloudTarget = {
  url: 'https://api.openai.com/v1/audio/transcriptions',
  model: 'gpt-transcribe',
  apiKey: 'test-key',
  label: 'OpenAI',
}

describe('OpenAiTranscriptionSession', () => {
  it('preserves multipart WAV bytes across owned, resampled and empty audio chunks', async () => {
    const uploads: Buffer[] = []
    const fetch: FetchLike = async (url, init) => {
      expect(url).toBe(openAi.url)
      expect(init?.method).toBe('POST')
      expect(init?.headers).toEqual({ Authorization: 'Bearer test-key' })
      const form = init?.body
      if (!(form instanceof FormData)) throw new Error('Expected multipart body')
      expect(form.get('model')).toBe('gpt-transcribe')
      expect(form.getAll('languages[]')).toEqual(['de'])
      expect(form.has('language')).toBe(false)
      const file = form.get('file')
      if (!(file instanceof File)) throw new Error('Expected WAV upload')
      expect(file.name).toBe('dictation.wav')
      expect(file.type).toBe('audio/wav')
      uploads.push(Buffer.from(await file.arrayBuffer()))
      return new Response(JSON.stringify({ text: ' complete dictation ' }))
    }
    const session = new OpenAiTranscriptionSession({
      fetch,
      readTarget: async () => openAi,
      language: 'de',
    })
    const input = new Float32Array([
      -2,
      -1,
      -0.5,
      -1 / 65536,
      0,
      0.5,
      1,
      2,
      Number.NaN,
      Infinity,
      -Infinity,
    ])
    session.feedAudio(input, 16000)
    input.fill(0)
    session.feedAudio(new Float32Array(), 16000)
    session.feedAudio(new Float32Array([0, 0.25, 0.5, 0.75, 1, 1.25]), 48000)
    expect(await session.finish()).toBe('complete dictation')
    expect(await session.finish()).toBe('')
    expect(uploads).toHaveLength(1)
    const wav = uploads[0]!
    expect(wav.subarray(0, 44).toString('hex')).toBe(
      '524946463e00000057415645666d74201000000001000100803e0000007d000002001000646174611a000000',
    )
    expect(Array.from({ length: 13 }, (_, i) => wav.readInt16LE(44 + i * 2))).toEqual([
      -32768, -32768, -16384, 0, 0, 16384, 32767, 32767, 0, 32767, -32768, 0, 24575,
    ])
  })

  it('sends a keyless server the singular language field and no Authorization header', async () => {
    let sent: RequestInit | undefined
    const fetch: FetchLike = async (_url, init) => {
      sent = init
      return new Response(JSON.stringify({ text: 'hola' }))
    }
    const session = new OpenAiTranscriptionSession({
      fetch,
      language: 'es',
      readTarget: async () => ({
        url: 'http://127.0.0.1:8000/v1/audio/transcriptions',
        model: 'whisper-large-v3-turbo',
        apiKey: '',
        label: '127.0.0.1:8000',
      }),
    })
    session.feedAudio(new Float32Array(160), 16000)
    expect(await session.finish()).toBe('hola')
    const form = sent?.body
    if (!(form instanceof FormData)) throw new Error('Expected multipart body')
    expect(form.get('language')).toBe('es')
    expect(form.has('languages[]')).toBe(false)
    expect(sent?.headers).toEqual({})
  })

  it('stops at the upload cap and reports the failing provider', async () => {
    const fetch: FetchLike = async () =>
      new Response(JSON.stringify({ error: { message: 'bad key sk-abc' } }), { status: 500 })
    const session = new OpenAiTranscriptionSession({ fetch, readTarget: async () => openAi })
    expect(session.feedAudio(new Float32Array(16_000 * 600), 16_000)).toBe(true)
    expect(session.feedAudio(new Float32Array(10), 16_000)).toBe(false)
    await expect(session.finish()).rejects.toThrow(
      'OpenAI transcription failed: bad key [redacted]',
    )
  })
})
