import { PackManifest } from '@shared/tools/manifest'
import type { PackDefinition } from '../../types'
import { captions } from './captions'
import { createListVoices } from './list-voices'
import { createMusic } from './music'
import { liveAudioRunnerDeps, liveAudioToolDeps } from './ports'
import type { AudioRunnerDeps, AudioToolDeps } from './ports'
import { createMusicRunner, createRecordingRunner, createVoiceoverRunner } from './runners'
import { AUDIO_SKILL } from './skill'
import { createSoundtrackRunner } from './soundtrack-runner'
import { soundtrack } from './soundtrack'
import { useRecording } from './use-recording'
import { createVoiceover } from './voiceover'

export const audioManifest = PackManifest.parse({
  id: 'audio',
  title: 'Audio',
  summary:
    'Voiceover with preset voices or your recordings, generated or library music, and captions from voiceover timings.',
  tier: 'free',
  version: '1.0.0',
})

/** The audio pack (spec 052). Voiceover, recordings and music run as jobs on the `audio` lane. */
export const createAudioPack = (
  tools: AudioToolDeps,
  runners: AudioRunnerDeps,
): PackDefinition => ({
  manifest: audioManifest,
  skill: AUDIO_SKILL,
  tools: [
    createVoiceover(tools),
    useRecording,
    createMusic(tools),
    captions,
    createListVoices(tools),
    soundtrack,
  ],
  runners: [
    createVoiceoverRunner(runners),
    createRecordingRunner(runners),
    createMusicRunner(runners),
    createSoundtrackRunner(),
  ],
})

export const pack: PackDefinition = createAudioPack(liveAudioToolDeps, liveAudioRunnerDeps)
