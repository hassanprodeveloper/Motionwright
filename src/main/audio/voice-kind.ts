import { voiceIdOf } from '@shared/library'

/** Until the sample-voice engine ships (spec 038, slice B), a sample voice can be chosen but not spoken. */
export const SAMPLE_NEEDS_ENGINE =
  'Speaking in sample voices needs the voice engine (coming in the next step). Choose a preset or a recording for now.'

/** Why a video's narration cannot be spoken again, or undefined when it is a preset voice (spec 021). */
export function refreshSkipReason(setting: string): string | undefined {
  const kind = voiceIdOf(setting).kind
  if (kind === 'preset') return undefined
  return kind === 'sample'
    ? SAMPLE_NEEDS_ENGINE
    : 'It uses a narration recording, which is played as it is.'
}
