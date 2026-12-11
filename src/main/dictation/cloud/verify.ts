// Adapted from Orca src/main/speech/openai-api-key-verification.ts (MIT, © 2026 Lovecast Inc.).
import type { OpenAiCompatibleSpeechProvider } from '@shared/dictation/cloud'
import { openAiCompatibleTranscriptionUrl } from './endpoint'
import {
  OPENAI_TRANSCRIPTION_URL,
  postTranscription,
  readErrorMessage,
  type FetchLike,
  type TranscriptionResponse,
} from './http'
import type { CloudKeys } from './keys'

const KEY_CHECK_TIMEOUT_MS = 10_000

type Deps = { keys: CloudKeys; fetch: FetchLike }

/** Refuses keys OpenAI rejects for transcription; offline or other failures still save. */
export async function saveVerifiedOpenAiKey({ keys, fetch }: Deps, apiKey: string): Promise<void> {
  const trimmed = apiKey.trim()
  if (trimmed) await rejectUnauthorized(fetch, OPENAI_TRANSCRIPTION_URL, trimmed, 'OpenAI')
  await keys.openAi.save(apiKey)
}

/** Same check against the provider's own endpoint, which also catches a wrong base URL. */
export async function saveVerifiedProvider(
  { keys, fetch }: Deps,
  input: OpenAiCompatibleSpeechProvider,
): Promise<void> {
  const provider = await keys.compatible.resolve(input)
  const url = openAiCompatibleTranscriptionUrl(provider.baseUrl)
  await rejectUnauthorized(fetch, url, provider.apiKey, new URL(url).host)
  await keys.compatible.save(provider)
}

async function rejectUnauthorized(
  fetchFn: FetchLike,
  url: string,
  apiKey: string,
  label: string,
): Promise<void> {
  let response: Response
  try {
    // An empty form is refused before any transcription, but only after the server checks the key.
    response = await postTranscription(
      fetchFn,
      url,
      apiKey,
      new FormData(),
      AbortSignal.timeout(KEY_CHECK_TIMEOUT_MS),
    )
  } catch {
    return
  }
  if (response.status === 404 || response.status === 405) {
    void response.body?.cancel().catch(() => undefined)
    throw new Error(`${label} has no transcription endpoint at ${url}. Check the base URL.`)
  }
  if (response.status !== 401) {
    void response.body?.cancel().catch(() => undefined)
    return
  }
  const data = (await response.json().catch(() => ({}))) as TranscriptionResponse
  const fallback = apiKey ? `${label} rejected this API key.` : `${label} needs an API key.`
  throw new Error(readErrorMessage(data, apiKey) ?? fallback)
}
