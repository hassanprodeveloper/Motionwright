import { voiceIdOf } from '@shared/library'
import type { SampleSpeaker } from './sample-speaker'

/**
 * Why a video's narration cannot be spoken again, or undefined when it can (spec 021): a recording is played as it is,
 * and a sample voice needs the voice pack and the voice engine (spec 038).
 */
export async function refreshSkipReason(
  setting: string,
  sample?: Pick<SampleSpeaker, 'blocker'>,
): Promise<string | undefined> {
  const choice = voiceIdOf(setting)
  if (choice.kind === 'preset') return undefined
  if (choice.kind === 'recording') return 'It uses a narration recording, which is played as it is.'
  return (
    (await sample?.blocker(choice.id)) ??
    (sample ? undefined : 'The voice engine is not available in this app.')
  )
}
