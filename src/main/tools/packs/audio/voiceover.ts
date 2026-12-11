import { z } from 'zod'
import { ToolManifest } from '@shared/tools/manifest'
import type { ToolOutcome } from '@shared/tools/manifest'
import { defineTool } from '../../types'
import { kitPresetId, presetOfPackId } from './kit-voice'
import { NO_VOICE_MODULE } from './list-voices'
import type { AudioToolDeps } from './ports'
import { PresetVoiceId, ScriptLine } from './schemas'
import type { VoiceoverPayload } from './schemas'

/** `lines` (written for the ear) wins over `script`. `voice`: a preset id; else the brand kit's. Recordings: audio_use_recording. */
export const VoiceoverInput = z
  .object({
    title: z.string().trim().min(1).max(80).default('Voiceover'),
    lines: z.array(ScriptLine).min(1).max(600).optional(),
    script: z.string().trim().min(1).max(30000).optional(),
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

export const QUEUED_SUMMARY =
  'Voiceover queued. End your turn now; you are resumed with the audio output and its sentence times when it is done.'

const err = (error: string, fix?: string): ToolOutcome => ({
  status: 'error',
  error,
  ...(fix ? { fix } : {}),
})
const PICK = 'Call audio_list_voices and pick a preset voice id, or ask the user.'

export const createVoiceover = (deps: AudioToolDeps) =>
  defineTool({
    manifest: voiceoverManifest,
    input: VoiceoverInput,
    run: async ({ title, lines, script, voice, speed }, ctx) => {
      let id = voice ? presetOfPackId(voice) : undefined
      let kitSpeed: number | undefined
      if (!id) {
        const kitId = ctx.session.state.brandKitId
        const kit = kitId ? await deps.brandVoice(kitId) : undefined
        if (!kit) return err('No voice was given and the brand kit has none.', PICK)
        id = kitPresetId(kit)
        if (!id) return err('The brand kit voice is a recording.', USE_RECORDING_FIX)
        if (kit.kind === 'preset') kitSpeed = kit.speed
      }
      const presets = await deps.presetVoices()
      if (!presets) return err(NO_VOICE_MODULE)
      if (!presets.some((v) => v.id === id)) {
        return PresetVoiceId.safeParse(id).success
          ? err(`"${id}" is not a preset voice.`, PICK)
          : err(`"${id}" is not a preset voice; it looks like a recording.`, USE_RECORDING_FIX)
      }
      const payload: VoiceoverPayload = {
        sessionId: ctx.session.id,
        title,
        ...(lines ? { lines } : { script: script ?? '' }),
        voice: id,
        speed: speed ?? kitSpeed ?? 1,
      }
      const { jobId, position } = await ctx.enqueue({
        sessionId: ctx.session.id,
        lane: 'audio',
        kind: 'audio.voiceover',
        payload,
        label: `Voiceover: ${title}`,
        waitedOn: true,
      })
      return { status: 'queued', summary: QUEUED_SUMMARY, jobId, position }
    },
  })
