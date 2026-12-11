// Adapted from Orca src/main/speech/cloud-transcription-target.ts (MIT, © 2026 Lovecast Inc.).
import type { SpeechModelProvider } from '@shared/dictation/types'
import type { CloudTranscription } from '../ports'
import { openAiCompatibleTranscriptionUrl } from './endpoint'
import { OPENAI_TRANSCRIPTION_URL, type CloudTarget, type FetchLike } from './http'
import type { CloudKeys } from './keys'
import { OpenAiTranscriptionSession } from './session'

export const OPENAI_COMPATIBLE_MODEL_ID = 'openai-compatible'

const OPENAI_MODEL_BY_ID: Record<string, string> = {
  'openai-gpt-transcribe': 'gpt-transcribe',
  // Retired ids a caller may still hold.
  'openai-gpt-4o-mini-transcribe': 'gpt-transcribe',
  'openai-gpt-4o-transcribe': 'gpt-transcribe',
}

/** Reads the key (and the compatible provider's URL) only when audio is ready to upload. */
export async function resolveCloudTarget(modelId: string, keys: CloudKeys): Promise<CloudTarget> {
  if (modelId === OPENAI_COMPATIBLE_MODEL_ID) {
    const provider = await keys.compatible.read()
    if (!provider) throw new Error('The OpenAI-compatible speech provider is not set up')
    const url = openAiCompatibleTranscriptionUrl(provider.baseUrl)
    return { url, model: provider.model, apiKey: provider.apiKey, label: new URL(url).host }
  }
  const model = OPENAI_MODEL_BY_ID[modelId]
  if (!model) throw new Error(`Unknown OpenAI transcription model: ${modelId}`)
  return { url: OPENAI_TRANSCRIPTION_URL, model, apiKey: await keys.openAi.read(), label: 'OpenAI' }
}

export function createCloudTranscription(deps: {
  keys: CloudKeys
  fetch: FetchLike
}): CloudTranscription {
  return {
    hasCredentials: (provider: SpeechModelProvider) =>
      provider === 'openai-compatible' ? deps.keys.compatible.has() : deps.keys.openAi.has(),
    startSession: (modelId, language) =>
      new OpenAiTranscriptionSession({
        fetch: deps.fetch,
        language,
        readTarget: () => resolveCloudTarget(modelId, deps.keys),
      }),
  }
}
