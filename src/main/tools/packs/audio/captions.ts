import { z } from 'zod'
import { TargetId } from '@shared/design-targets'
import { ToolManifest } from '@shared/tools/manifest'
import { notImplemented } from '../../../harness/not-implemented'
import { defineTool } from '../../types'

/** Portrait comes from `portrait`, else from the destination's canvas, else landscape. */
export const CaptionsInput = z.object({
  /** The audio output of audio_voiceover or audio_use_recording. */
  audioOutputId: z.uuid(),
  /** A design or video target id (`@shared/design-targets`); tall canvases get 24-character lines. */
  destination: TargetId.optional(),
  portrait: z.boolean().optional(),
})
export type CaptionsInput = z.infer<typeof CaptionsInput>

/** `precision: 'none'` (a recording with no script and no Whisper): no times to build cues from. */
export const NO_TIMES_ERROR =
  'This audio has no sentence or word times, so captions cannot be timed.'
export const NO_TIMES_FIX =
  'Pass the script to audio_use_recording again, or install the speech-to-text module on the Setup page.'

/** Shown whenever `precision !== 'word'`. */
export const SENTENCE_CAPTIONS_WARNING =
  'These captions follow sentence times, not words (no speech-to-text module), so lines may change a little early or late.'

export const captionsManifest = ToolManifest.parse({
  name: 'audio_captions',
  pack: 'audio',
  version: '1.0.0',
  label: 'Making captions',
  summary:
    'Captions and subtitles from a voiceover: timed cues of at most two short lines, ready to show in a video.',
  description:
    'Builds caption cues from the timings of an audio output made by audio_voiceover or audio_use_recording and adds them as captions.json ({start, end, lines}[]) in a new version of that output. Lines are at most 32 characters (24 on portrait destinations), cues 0.8 to 3.5 seconds. Returns the new version handle and the first cues; the video tools read captions from it. Style captions, never retime them. Without word times, cues follow sentences and a warning is returned; with no times at all it is an error.',
  keywords: [
    'captions',
    'subtitles',
    'srt',
    'text on screen',
    'transcript',
    'accessibility',
    'words',
    'karaoke',
  ],
  examples: [
    'add captions to the video',
    'burn in subtitles for the voiceover',
    'I want the words on screen as they are spoken',
  ],
  risk: 'local',
})

export const captions = defineTool({
  manifest: captionsManifest,
  input: CaptionsInput,
  run: async () => notImplemented('audio_captions'),
})
