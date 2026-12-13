import { z } from 'zod'
import { ToolManifest } from '@shared/tools/manifest'
import { defineTool } from '../../types'
import { Score } from './soundtrack-score'
import type { SoundtrackPayload } from './soundtrack-score'

export const SoundtrackInput = z.object({
  title: z.string().trim().min(1).max(80).default('Soundtrack'),
  score: Score,
})
export type SoundtrackInput = z.infer<typeof SoundtrackInput>

export const soundtrackManifest = ToolManifest.parse({
  name: 'audio_soundtrack',
  pack: 'audio',
  version: '1.0.0',
  label: 'Queueing the synth track',
  summary:
    'Compose a synth track from a JSON score (bpm, bars, drums, bass, lead, pad, risers) and render it to a beat-aligned WAV.',
  description:
    'Queues a render job and returns at once; end your turn and you are resumed with the audio output (soundtrack.wav plus beats.json with every beat time). The score is data, not code: bpm, bars, beatsPerBar and tracks. Drum tracks (kick, snare, hat) take a one-bar step pattern like "x...x...x...x..." (X accents); bass, lead and pad take notes { at (beats), dur (beats), pitch (C2 or a MIDI number) } with a wave, an ADSR envelope and an optional filter sweep; riser tracks take hits { at, beats }. Each track has gain, pan, an optional echo and fromBar/toBar to arrange sections. Length must be 5 to 180 s (bars x beatsPerBar x 60 / bpm). The same score gives the same file. Pass the output to video_write as audio and cut on the beats.json times.',
  keywords: [
    'synth',
    'chiptune',
    'bpm',
    'beat grid',
    'kick',
    'snare',
    'hi-hat',
    'bassline',
    'composed',
    'beat sync',
    'electronic',
    'code music',
  ],
  examples: [
    'compose a 120 bpm synth beat with kick snare and bass',
    'make an electronic track I can cut the video to on the beat',
    'write a chiptune loop with a lead and a riser into the drop',
  ],
  risk: 'local',
  async: true,
})

export const soundtrack = defineTool({
  manifest: soundtrackManifest,
  input: SoundtrackInput,
  run: async ({ title, score }, ctx) => {
    const payload: SoundtrackPayload = { sessionId: ctx.session.id, title, score }
    const { jobId, position } = await ctx.enqueue({
      sessionId: ctx.session.id,
      lane: 'audio',
      kind: 'audio.soundtrack',
      payload,
      label: `Soundtrack: ${title}`,
      waitedOn: true,
    })
    return {
      status: 'queued',
      summary:
        'Soundtrack queued. End your turn now; you are resumed with the audio output (soundtrack.wav and beats.json).',
      jobId,
      position,
    }
  },
})
