// Adapted from Orca src/renderer/src/components/settings/voice/voice-speech-model-descriptions.ts (MIT, © 2026 Lovecast Inc.).
import type { SpeechModelManifest } from '@shared/dictation/types'

/** One line on what a model is good at; the catalog's own description wins when it has one. */
export function speechModelDescription(manifest: SpeechModelManifest): string | undefined {
  if (manifest.description) return manifest.description
  if (manifest.provider === 'openai') return 'Sends your audio to OpenAI.'
  if (manifest.provider === 'openai-compatible')
    return 'Sends your audio to the service you set up.'
  const languages = manifest.languages.length
  switch (manifest.id) {
    case 'parakeet-tdt-0.6b-v3-int8':
      return `Fast. ${languages} European languages.`
    case 'parakeet-tdt-0.6b-v2-int8':
      return 'Fast. English only, and the most accurate at it.'
    case 'parakeet-unified-en-0.6b':
      return 'English only. Words appear as you speak.'
    case 'whisper-tiny':
      return 'Smallest download. Good for trying dictation out.'
    case 'whisper-large-v3-turbo':
      return 'Most languages, about 100. Slow without a GPU.'
    case 'sense-voice-zh-en-ja-ko-yue':
      return 'Fast. For Chinese, Japanese and Korean.'
    case 'nemotron-3.5-asr-streaming-0.6b':
      return `${languages} languages, including Arabic, Hindi and Japanese.`
    default:
      return undefined
  }
}
