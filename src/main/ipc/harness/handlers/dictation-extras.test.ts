import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { DICTATION_CLEANUP_AGENT } from '@shared/dictation/cleanup'
import { DictationSettings } from '@shared/dictation/settings'
import { dictationExtrasContract } from '@shared/ipc/harness/contract-dictation-extras'
import type { SecretCipher } from '../../../dictation/cloud/secret-file'
import { createDictationExtras } from './dictation-extras'
import { ipcFor } from './ipc-kit'

const cipher: SecretCipher = {
  isAvailable: () => true,
  encrypt: (t) => Buffer.from(t),
  decrypt: (d) => d.toString(),
}

async function build(over: Partial<Parameters<typeof createDictationExtras>[0]> = {}) {
  const extras = createDictationExtras({
    root: await mkdtemp(join(tmpdir(), 'mw-extras-')),
    cipher,
    settings: () =>
      DictationSettings.parse({ aiCleanup: true, aiCleanupConsentAgent: DICTATION_CLEANUP_AGENT }),
    claudePath: async () => '/bin/claude',
    env: () => ({}),
    fetch: async () => new Response('{}', { status: 400 }),
    run: async () => ({ ok: true, stdout: 'Clean.' }),
    ...over,
  })
  return { ...extras, invoke: ipcFor(extras.handlers) }
}

describe('dictation extras handlers', () => {
  it('handle every channel of the contract', async () => {
    const { handlers } = await build()
    expect(Object.keys(handlers).sort()).toEqual(Object.keys(dictationExtrasContract).sort())
  })

  it('save, report and clear the OpenAI key without returning it', async () => {
    const { invoke, cloud } = await build()
    expect(await invoke('dictation:openAiKeyStatus')).toEqual({
      configured: false,
      encrypted: true,
    })
    expect(await invoke('dictation:saveOpenAiKey', { apiKey: 'sk-1' })).toEqual({
      configured: true,
      encrypted: true,
    })
    expect(await cloud.hasCredentials('openai')).toBe(true)
    expect(await invoke('dictation:clearOpenAiKey')).toEqual({ configured: false, encrypted: true })
  })

  it('reports an unencrypted key when no keychain is available', async () => {
    const log = vi.fn()
    const { invoke } = await build({ cipher: undefined, log })
    expect(await invoke('dictation:saveOpenAiKey', { apiKey: 'sk-1' })).toEqual({
      configured: true,
      encrypted: false,
    })
    expect(log).toHaveBeenCalled()
  })

  it('does not save a key OpenAI rejects', async () => {
    const { invoke } = await build({
      fetch: async () =>
        new Response(JSON.stringify({ error: { message: 'no' } }), { status: 401 }),
    })
    await expect(invoke('dictation:saveOpenAiKey', { apiKey: 'sk-bad' })).rejects.toThrow('no')
    expect(await invoke('dictation:openAiKeyStatus')).toMatchObject({ configured: false })
  })

  it('saves, summarizes and clears the compatible provider', async () => {
    const { invoke, cloud } = await build()
    expect(await invoke('dictation:compatibleProvider')).toBeNull()
    const provider = { baseUrl: 'https://api.groq.com/openai/v1', model: 'whisper', apiKey: 'k' }
    await invoke('dictation:saveCompatibleProvider', provider)
    expect(await invoke('dictation:compatibleProvider')).toEqual({
      baseUrl: provider.baseUrl,
      model: 'whisper',
      hasApiKey: true,
    })
    await invoke('dictation:saveCompatibleProvider', { ...provider, apiKey: '', model: 'w2' })
    expect(await invoke('dictation:compatibleProvider')).toMatchObject({ hasApiKey: true })
    expect(await cloud.hasCredentials('openai-compatible')).toBe(true)
    await invoke('dictation:clearCompatibleProvider')
    expect(await invoke('dictation:compatibleProvider')).toBeNull()
  })

  it('cleans text and answers cancel', async () => {
    const { invoke } = await build()
    expect(await invoke('dictation:cleanUp', { text: 'hi', requestId: 'r' })).toMatchObject({
      status: 'cleaned',
      text: 'Clean.',
    })
    await expect(invoke('dictation:cancelCleanUp', { requestId: 'r' })).resolves.toBeUndefined()
  })
})
