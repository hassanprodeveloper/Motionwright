import { z } from 'zod'
import { ToolManifest } from '@shared/tools/manifest'
import type { ToolOutcome } from '@shared/tools/manifest'
import { defineTool } from '../../types'
import { isRemovedPresetVoice, REMOVED_VOICE_MESSAGE } from '@shared/removed-voice'
import { ownVoiceId } from '@shared/voices'
import { ALL_VOICES } from './list-voices'
import { kitVoiceOf } from './kit-voice'
import type { AudioToolDeps } from './ports'
import { ScriptLine } from './schemas'
import type { VoiceoverPayload } from './schemas'

/** `lines` (written for the ear) wins over `script`. `voice`: `pack-<id>` or `own-<id>`; else the brand kit's. Recordings: audio_use_recording. */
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
    "Voiceover narration: speak script lines in a sample voice or the user's own voice with delivery and pauses; returns sentence timings.",
  description:
    'Queues a voiceover job and returns at once; end your turn and you are resumed with the audio output and its sentence times when it is done. Write lines for the ear, one sentence each, with a delivery (neutral, warm, upbeat, calm, emphatic, soft) and a pause after (none, short, beat, long). voice is a sample voice `pack-<id>` or an own voice `own-<id>` from audio_list_voices; without it the brand kit voice is used. The old preset voices were removed. A recording (a voice element that is not a sample) cannot speak new text: use audio_use_recording. Voices are made on the computer and can take several minutes on older ones: tell the user. Pace scenes to the returned times; make captions with audio_captions.',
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
  requires: [{ kind: 'module', id: 'voice-engine' }],
})

export const QUEUED_SUMMARY =
  'Voiceover queued. It can take several minutes on older computers; tell the user. End your turn now; you are resumed with the audio output and its sentence times when it is done.'

const err = (error: string, fix?: string): ToolOutcome => ({
  status: 'error',
  error,
  ...(fix ? { fix } : {}),
})
const PICK =
  'Call audio_list_voices and pick a sample (pack-<id>) or own (own-<id>) voice id, or ask the user.'

const NOT_INSTALLED =
  'Call audio_list_voices; sample voices need the voice pack from the Setup page.'

export const createVoiceover = (deps: AudioToolDeps) =>
  defineTool({
    manifest: voiceoverManifest,
    input: VoiceoverInput,
    run: async ({ title, lines, script, voice, speed }, ctx) => {
      let id = voice
      if (!id) {
        const kitId = ctx.session.state.brandKitId
        const kit = kitId ? await deps.brandVoice(kitId) : undefined
        if (!kit) return err('No voice was given and the brand kit has none.', PICK)
        const k = kitVoiceOf(kit)
        if (k.kind === 'removed') return err(REMOVED_VOICE_MESSAGE, PICK)
        if (k.kind === 'recording')
          return err('The brand kit voice is a recording.', USE_RECORDING_FIX)
        id = k.ref
      }
      if (isRemovedPresetVoice(id)) return err(REMOVED_VOICE_MESSAGE, PICK)
      const own = ownVoiceId(id)
      if (own !== undefined) {
        if (!(await deps.ownVoices()).some((v) => v.id === own))
          return err(`"${id}" is not one of the user's own voices.`, PICK)
      } else if (id.startsWith('pack-')) {
        const samples = await ctx.elements.search('', ['voice'], ALL_VOICES)
        if (!samples.some((e) => e.id === id && e.source === 'pack'))
          return err(`"${id}" is not an installed sample voice.`, NOT_INSTALLED)
      } else
        return err(
          `"${id}" is not a sample or own voice; it looks like a recording.`,
          USE_RECORDING_FIX,
        )
      const blocked = await deps.engineBlocker()
      if (blocked) return err(blocked)
      const payload: VoiceoverPayload = {
        sessionId: ctx.session.id,
        title,
        ...(lines ? { lines } : { script: script ?? '' }),
        voice: id,
        speed: speed ?? 1,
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
