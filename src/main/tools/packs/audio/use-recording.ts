import { z } from 'zod'
import { ToolManifest } from '@shared/tools/manifest'
import { defineTool } from '../../types'
import { elementOf } from './schemas'
import type { RecordingPayload } from './schemas'

export const UseRecordingInput = z.object({
  title: z.string().trim().min(1).max(80).default('Narration'),
  /** The voice element (an @-mention or from audio_list_voices). */
  recording: elementOf('voice'),
  /** What the recording says, if known; gives sentence timing when Whisper is not installed. */
  script: z.string().trim().min(1).max(6000).optional(),
})
export type UseRecordingInput = z.infer<typeof UseRecordingInput>

export const NO_WHISPER_WARNING =
  'The speech-to-text module is not installed, so timings follow sentences, not words. Captions will be less exact.'

export const useRecordingManifest = ToolManifest.parse({
  name: 'audio_use_recording',
  pack: 'audio',
  version: '1.0.0',
  label: 'Preparing your recording',
  summary:
    'Use a narration recording the user made as the voiceover: played as it is, timed for scenes and captions.',
  description:
    'Queues a job that copies a narration recording (a voice element from the library or an @-mention) into an audio output and measures its sentence and word times; end your turn and you are resumed with the output and the times. The recording is played as it is; it cannot say new text. With the speech-to-text module installed, times are per word; without it, pass script (what the recording says) and times are estimated per sentence, with a warning.',
  keywords: [
    'recording',
    'my voice',
    'narration',
    'upload',
    'voiceover',
    'own audio',
    'voice memo',
    'transcribe',
  ],
  examples: [
    'use my recorded narration @intro-take',
    'I recorded the voiceover myself, use that',
    'put my voice memo under the video',
  ],
  risk: 'local',
  async: true,
})

export const useRecording = defineTool({
  manifest: useRecordingManifest,
  input: UseRecordingInput,
  run: async ({ title, recording, script }, ctx) => {
    if (!(await ctx.elements.get(recording)))
      return {
        status: 'error',
        error: 'That recording is not in the library.',
        fix: 'Call audio_list_voices to see the recordings the user has.',
      }
    const payload: RecordingPayload = {
      sessionId: ctx.session.id,
      title,
      recording,
      ...(script ? { script } : {}),
    }
    const { jobId, position } = await ctx.enqueue({
      sessionId: ctx.session.id,
      lane: 'audio',
      kind: 'audio.recording',
      payload,
      label: `Recording: ${title}`,
      waitedOn: true,
    })
    return {
      status: 'queued',
      summary:
        'Recording queued. End your turn now; you are resumed with the audio output and its times when it is ready.',
      jobId,
      position,
    }
  },
})
