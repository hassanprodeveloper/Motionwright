import { z } from 'zod'
import { ToolManifest } from '@shared/tools/manifest'
import { notImplemented } from '../../../harness/not-implemented'
import { defineTool } from '../../types'
import type { AudioToolDeps } from './ports'
import { ScriptLine } from './schemas'

/** `lines` (written for the ear) wins over `script`. `voice`: a preset id; else the brand kit's. Recordings: audio_use_recording. */
export const VoiceoverInput = z
  .object({
    title: z.string().trim().min(1).max(80).default('Voiceover'),
    lines: z.array(ScriptLine).min(1).max(120).optional(),
    script: z.string().trim().min(1).max(6000).optional(),
    voice: z.string().trim().min(1).max(80).optional(),
    speed: z.number().min(0.5).max(2).optional(),
  })
  .refine((v) => v.lines !== undefined || v.script !== undefined, {
    message: 'Give lines (preferred) or a script with something to say.',
  })
export type VoiceoverInput = z.infer<typeof VoiceoverInput>

export const USE_RECORDING_FIX =
  'That voice is a recording, which cannot say new text. Use audio_use_recording with it.'

export const voiceoverManifest = ToolManifest.parse({
  name: 'audio_voiceover',
  pack: 'audio',
  version: '1.0.0',
  label: 'Queueing the voiceover',
  summary:
    'Voiceover narration: speak script lines in a preset voice with delivery and pauses; returns sentence timings.',
  description:
    'Queues a voiceover job and returns at once; end your turn and you are resumed with the audio output and its sentence times when it is done. Write lines for the ear, one sentence each, with a delivery (neutral, warm, upbeat, calm, emphatic, soft) and a pause after (none, short, beat, long). voice is a preset id from audio_list_voices; without it the brand kit voice is used. A voice-pack sample `pack-<id>` is preset `<id>`. A recording (a voice element, or a brand kit voice that is an element) cannot speak new text: use audio_use_recording. Pace scenes to the returned times; make captions with audio_captions.',
  keywords: [
    'voiceover',
    'narration',
    'voice',
    'speech',
    'tts',
    'speak',
    'read aloud',
    'narrator',
    'script',
    'audio',
  ],
  examples: [
    'add a voiceover to my video',
    'narrate this script in a warm voice',
    'can someone read the text out loud?',
  ],
  risk: 'local',
  async: true,
  requires: [
    { kind: 'module', id: 'speech-runtime' },
    { kind: 'module', id: 'kokoro-voices' },
  ],
})

export const createVoiceover = (deps: AudioToolDeps) =>
  defineTool({
    manifest: voiceoverManifest,
    input: VoiceoverInput,
    run: async () => {
      void deps
      return notImplemented('audio_voiceover')
    },
  })
