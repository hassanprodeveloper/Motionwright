// Adapted from Orca src/main/speech/openai-transcription-client.ts (MIT, © 2026 Lovecast Inc.).
export type FetchLike = typeof fetch

export type TranscriptionResponse = { text?: unknown; error?: { message?: unknown } }

export type CloudTarget = {
  url: string
  model: string
  /** Empty when the server takes no key. */
  apiKey: string
  /** Names the service in errors. */
  label: string
}

export const OPENAI_TRANSCRIPTION_URL = 'https://api.openai.com/v1/audio/transcriptions'

export function sanitizeErrorMessage(message: string, apiKey = ''): string {
  if (/incorrect api key provided:/i.test(message)) return 'Incorrect OpenAI API key provided.'
  // Other providers' keys have other shapes, so also redact the exact key sent (unless it's a placeholder like "x").
  const sanitized = (apiKey.length >= 8 ? message.split(apiKey).join('[redacted]') : message)
    .replace(/\bsk-[A-Za-z0-9_-]+/g, '[redacted]')
    .replace(/\bBearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer [redacted]')
    .trim()
  return sanitized || 'Transcription request failed'
}

export function readErrorMessage(data: TranscriptionResponse, apiKey = ''): string | undefined {
  return typeof data.error?.message === 'string'
    ? sanitizeErrorMessage(data.error.message, apiKey)
    : undefined
}

/** The one request both transcription and the key check send. */
export function postTranscription(
  fetchFn: FetchLike,
  url: string,
  apiKey: string,
  form: FormData,
  signal: AbortSignal,
): Promise<Response> {
  return fetchFn(url, {
    method: 'POST',
    // Bearer auth only: keep the provider's cookies out of the app session.
    credentials: 'omit',
    signal,
    // Local servers that take no key get no Authorization header.
    headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
    body: form,
  })
}
