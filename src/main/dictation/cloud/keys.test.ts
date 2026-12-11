import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { createCloudTranscription, resolveCloudTarget } from '.'
import { createCloudKeys } from './keys'
import { noCipher, type SecretCipher } from './secret-file'
import { saveVerifiedOpenAiKey, saveVerifiedProvider } from './verify'

const reverse = (s: string): string => [...s].reverse().join('')
const fakeCipher: SecretCipher = {
  isAvailable: () => true,
  encrypt: (t) => Buffer.from(reverse(t)),
  decrypt: (d) => reverse(d.toString()),
}
const keysIn = async (cipher: SecretCipher, warn?: (m: string) => void) =>
  createCloudKeys({ dir: await mkdtemp(join(tmpdir(), 'mw-keys-')), cipher, ...(warn && { warn }) })

describe('cloud keys', () => {
  it('seals the OpenAI key and reports it encrypted', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-keys-'))
    const keys = createCloudKeys({ dir, cipher: fakeCipher })
    expect(await keys.openAi.has()).toBe(false)
    await keys.openAi.save('  sk-secret  ')
    expect(await keys.openAi.encrypted()).toBe(true)
    expect(await keys.openAi.read()).toBe('sk-secret')
    expect(await readFile(join(dir, 'openai-speech-token.enc'), 'utf8')).not.toContain('sk-secret')
    await keys.openAi.clear()
    expect(await keys.openAi.has()).toBe(false)
    await expect(keys.openAi.read()).rejects.toThrow('not configured')
  })

  it('stores plaintext with a warning when the OS cannot encrypt', async () => {
    const warn = vi.fn()
    const keys = await keysIn(noCipher, warn)
    await keys.openAi.save('sk-plain')
    expect(warn).toHaveBeenCalledOnce()
    expect(await keys.openAi.encrypted()).toBe(false)
    expect(await keys.openAi.read()).toBe('sk-plain')
  })

  it('keeps the saved provider key on a blank key only while the endpoint is unchanged', async () => {
    const keys = await keysIn(fakeCipher)
    await keys.compatible.save({
      baseUrl: 'https://api.groq.com/openai/v1',
      model: 'm',
      apiKey: 'k1',
    })
    const same = await keys.compatible.resolve({
      baseUrl: 'https://api.groq.com/openai/v1/audio/transcriptions/',
      model: ' m2 ',
      apiKey: '',
    })
    expect(same).toEqual({
      baseUrl: 'https://api.groq.com/openai/v1/audio/transcriptions/',
      model: 'm2',
      apiKey: 'k1',
    })
    const other = await keys.compatible.resolve({
      baseUrl: 'https://other.example/v1',
      model: 'm',
      apiKey: '',
    })
    expect(other.apiKey).toBe('')
    expect(await keys.compatible.summary()).toEqual({
      baseUrl: 'https://api.groq.com/openai/v1',
      model: 'm',
      hasApiKey: true,
    })
    await expect(
      keys.compatible.resolve({ baseUrl: 'ftp://x', model: 'm', apiKey: '' }),
    ).rejects.toThrow('http')
  })
})

describe('verification and targets', () => {
  const respond = (status: number, body: unknown = {}) =>
    vi.fn(async () => new Response(JSON.stringify(body), { status }))

  it('refuses a key OpenAI rejects, saves when the answer is not a 401 or when offline', async () => {
    const keys = await keysIn(fakeCipher)
    const rejecting = respond(401, { error: { message: 'Incorrect API key provided: x' } })
    await expect(saveVerifiedOpenAiKey({ keys, fetch: rejecting }, 'sk-bad')).rejects.toThrow(
      'Incorrect OpenAI API key provided.',
    )
    expect(await keys.openAi.has()).toBe(false)
    await saveVerifiedOpenAiKey({ keys, fetch: respond(400) }, 'sk-good')
    expect(await keys.openAi.read()).toBe('sk-good')
    const offline = vi.fn(async () => Promise.reject(new Error('offline')))
    await saveVerifiedOpenAiKey({ keys, fetch: offline }, 'sk-offline')
    expect(await keys.openAi.read()).toBe('sk-offline')
  })

  it('flags a wrong base URL and saves a verified provider', async () => {
    const keys = await keysIn(fakeCipher)
    const input = { baseUrl: 'https://x.example/v1', model: 'whisper', apiKey: 'k' }
    await expect(saveVerifiedProvider({ keys, fetch: respond(404) }, input)).rejects.toThrow(
      'Check the base URL',
    )
    await saveVerifiedProvider({ keys, fetch: respond(400) }, input)
    expect((await keys.compatible.read())?.model).toBe('whisper')
  })

  it('resolves targets by model id, mapping retired ids', async () => {
    const keys = await keysIn(fakeCipher)
    await keys.openAi.save('sk-1')
    expect(await resolveCloudTarget('openai-gpt-4o-transcribe', keys)).toMatchObject({
      model: 'gpt-transcribe',
      apiKey: 'sk-1',
      label: 'OpenAI',
    })
    await expect(resolveCloudTarget('openai-compatible', keys)).rejects.toThrow('not set up')
    await expect(resolveCloudTarget('nope', keys)).rejects.toThrow('Unknown')
    await keys.compatible.save({ baseUrl: 'http://127.0.0.1:8000/v1', model: 'w', apiKey: '' })
    expect(await resolveCloudTarget('openai-compatible', keys)).toMatchObject({
      url: 'http://127.0.0.1:8000/v1/audio/transcriptions',
      label: '127.0.0.1:8000',
    })
    const cloud = createCloudTranscription({ keys, fetch })
    expect(await cloud.hasCredentials('openai')).toBe(true)
    expect(await cloud.hasCredentials('openai-compatible')).toBe(true)
  })
})
