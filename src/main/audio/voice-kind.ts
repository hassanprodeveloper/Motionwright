import { voiceIdOf } from '@shared/library'
import type { SampleSpeaker } from './sample-speaker'

/** Why there is no voice to speak with: none was chosen, or the one the file named was a removed preset (spec 038). */
export const noVoiceReason = (removedVoice?: string): string =>
  removedVoice
    ? 'Its voice is no longer available. Choose a new voice for this video, then refresh the voiceover.'
    : 'No voiceover.'

/**
 * Why a video's narration cannot be spoken again, or undefined when it can (spec 021): a recording is played as it is,
 * a removed preset voice needs a new choice, and a sample voice needs the voice pack and the voice engine (spec 038).
 */
export async function refreshSkipReason(
  setting: string,
  sample?: Pick<SampleSpeaker, 'blocker'>,
): Promise<string | undefined> {
  const choice = voiceIdOf(setting)
  if (choice.kind === 'removed') return noVoiceReason(choice.id)
  if (choice.kind === 'recording') return 'It uses a narration recording, which is played as it is.'
  return (
    (await sample?.blocker(choice.id)) ??
    (sample ? undefined : 'The voice engine is not available in this app.')
  )
}
