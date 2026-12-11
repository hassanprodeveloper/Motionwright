// Adapted from Orca src/shared/speech/speech-types.ts (MIT, © 2026 Lovecast Inc.), as Zod schemas.
import { z } from 'zod'

export const OpenAiCompatibleSpeechProvider = z.object({
  baseUrl: z.url(),
  model: z.string().min(1),
  /** Empty for servers that take no key. */
  apiKey: z.string(),
})
export type OpenAiCompatibleSpeechProvider = z.infer<typeof OpenAiCompatibleSpeechProvider>

export const OpenAiCompatibleSpeechProviderSummary = OpenAiCompatibleSpeechProvider.omit({
  apiKey: true,
}).extend({ hasApiKey: z.boolean() })
export type OpenAiCompatibleSpeechProviderSummary = z.infer<
  typeof OpenAiCompatibleSpeechProviderSummary
>

export const DictationCleanupResult = z.discriminatedUnion('status', [
  z.object({
    status: z.literal('cleaned'),
    text: z.string(),
    agentLabel: z.string(),
    model: z.string(),
    elapsedMs: z.number(),
  }),
  z.object({ status: z.literal('failed'), reason: z.string() }),
  z.object({ status: z.literal('timed-out') }),
  z.object({ status: z.literal('canceled') }),
  z.object({ status: z.literal('off') }),
])
export type DictationCleanupResult = z.infer<typeof DictationCleanupResult>
