import { z } from 'zod'
import {
  DictationCleanupResult,
  OpenAiCompatibleSpeechProvider,
  OpenAiCompatibleSpeechProviderSummary,
} from '../../dictation/cloud'

// Ten minutes of fast speech is under 20,000 characters; anything far past it isn't dictation (Orca).
export const MAX_CLEANUP_TEXT_LENGTH = 100_000

const KeyStatus = z.object({
  configured: z.boolean(),
  /** False when the OS keychain is unavailable and the key could not be encrypted at rest. */
  encrypted: z.boolean(),
})

/** Dictation's AI cleanup and cloud transcription keys (spec 060, slices 5 and 6). */
export const dictationExtrasContract = {
  /** Runs AI cleanup on dictated text; `off` when cleanup is off or not consented. */
  'dictation:cleanUp': {
    input: z.object({
      text: z.string().max(MAX_CLEANUP_TEXT_LENGTH),
      requestId: z.string().min(1),
    }),
    output: DictationCleanupResult,
  },
  'dictation:cancelCleanUp': { input: z.object({ requestId: z.string() }), output: z.void() },
  'dictation:openAiKeyStatus': { input: z.void(), output: KeyStatus },
  /** Verifies the key with OpenAI before saving; never returned afterwards. */
  'dictation:saveOpenAiKey': { input: z.object({ apiKey: z.string().min(1) }), output: KeyStatus },
  'dictation:clearOpenAiKey': { input: z.void(), output: KeyStatus },
  'dictation:compatibleProvider': {
    input: z.void(),
    output: OpenAiCompatibleSpeechProviderSummary.nullable(),
  },
  /** A blank key keeps the saved one while the base URL is unchanged; verified before saving. */
  'dictation:saveCompatibleProvider': { input: OpenAiCompatibleSpeechProvider, output: z.void() },
  'dictation:clearCompatibleProvider': { input: z.void(), output: z.void() },
} as const
