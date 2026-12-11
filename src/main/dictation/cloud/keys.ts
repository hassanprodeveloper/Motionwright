// Adapted from Orca src/main/speech/{openai-api-key-store,openai-compatible-speech-provider-store}.ts (MIT, © 2026 Lovecast Inc.).
import { join } from 'node:path'
import { OpenAiCompatibleSpeechProvider } from '@shared/dictation/cloud'
import { isSameOpenAiCompatibleEndpoint, openAiCompatibleTranscriptionUrl } from './endpoint'
import { createSecretFile, type SecretCipher } from './secret-file'

type Deps = { dir: string; cipher: SecretCipher; warn?: (message: string) => void }

/** The OpenAI key and the OpenAI-compatible provider, each sealed in its own file under `dir`. */
export function createCloudKeys({ dir, cipher, warn }: Deps) {
  const keyFile = createSecretFile(join(dir, 'openai-speech-token.enc'), cipher, 'OpenAI key', warn)
  const providerFile = createSecretFile(
    join(dir, 'openai-compatible-speech-provider.enc'),
    cipher,
    'speech provider',
    warn,
  )

  const readProvider = async (): Promise<OpenAiCompatibleSpeechProvider | null> => {
    const raw = await providerFile.read()
    if (raw === null) return null
    const parsed = OpenAiCompatibleSpeechProvider.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  }

  return {
    openAi: {
      has: keyFile.has,
      encrypted: keyFile.encrypted,
      read: async (): Promise<string> => {
        const key = await keyFile.read()
        if (key === null) throw new Error('OpenAI API key is not configured')
        return key
      },
      save: async (apiKey: string): Promise<void> => {
        const trimmed = apiKey.trim()
        if (!trimmed) throw new Error('OpenAI API key is required')
        await keyFile.save(trimmed)
      },
      clear: keyFile.clear,
    },
    compatible: {
      has: providerFile.has,
      read: readProvider,
      clear: providerFile.clear,
      summary: async () => {
        const provider = await readProvider().catch(() => null)
        return provider
          ? { baseUrl: provider.baseUrl, model: provider.model, hasApiKey: provider.apiKey !== '' }
          : null
      },
      /** A blank key keeps the saved one only while the base URL reaches the same endpoint. */
      resolve: async (input: OpenAiCompatibleSpeechProvider) => {
        const baseUrl = input.baseUrl.trim()
        const model = input.model.trim()
        openAiCompatibleTranscriptionUrl(baseUrl)
        if (!model) throw new Error('Enter the model name the provider expects')
        let apiKey = input.apiKey.trim()
        if (!apiKey) {
          const saved = await readProvider().catch(() => null)
          if (saved && isSameOpenAiCompatibleEndpoint(saved.baseUrl, baseUrl)) apiKey = saved.apiKey
        }
        return { baseUrl, model, apiKey }
      },
      save: (provider: OpenAiCompatibleSpeechProvider) =>
        providerFile.save(JSON.stringify(provider)),
    },
  }
}
export type CloudKeys = ReturnType<typeof createCloudKeys>
