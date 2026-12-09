import { z } from 'zod'
import { RefreshOutcome, VideoVoiceStatus } from '../voiceover'

/** Voiceover refresh channels (spec 021), spread into the main contract. */
export const voiceoverContract = {
  /** Every video and whether it can be re-voiced; ineligible ones carry a plain reason. */
  'voiceover:list': { input: z.object({}), output: z.array(VideoVoiceStatus) },
  /** Speaks one video's narration again and saves a NEW version. Never throws; the outcome says what happened. */
  'voiceover:refresh': { input: z.object({ id: z.uuid() }), output: RefreshOutcome },
}
