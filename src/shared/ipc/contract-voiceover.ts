import { z } from 'zod'
import { RefreshOutcome, VideoVoiceStatus } from '../voiceover'

/** Voiceover refresh channels (spec 021), spread into the main contract. */
export const voiceoverContract = {
  /** Every video and whether it can be re-voiced; ineligible ones carry a plain reason. */
  'voiceover:list': { input: z.object({}), output: z.array(VideoVoiceStatus) },
  /** Speaks one video's narration again and saves a NEW version. Never throws; the outcome says what happened. */
  /** Cancels the background voiceover of a generation; false when none was running (spec 047). */
  'voiceover:cancel': { input: z.object({ id: z.uuid() }), output: z.boolean() },
  'voiceover:refresh': { input: z.object({ id: z.uuid() }), output: RefreshOutcome },
}
