export const VOICEOVER_JOB = 'audio.voiceover'
export const RECORDING_JOB = 'audio.recording'
export const MUSIC_JOB = 'audio.music'
export const VOICE_STEP = 'Voice is being generated'
export const RECORDING_STEP = 'Recording is being timed'
export const MUSIC_STEP = 'Music is being made'

export { createMusicRunner } from './music-runner'
export { createRecordingRunner } from './recording-runner'

/** Why the voiceover runner is in its own file: it is the only runner with parts and checkpoints. */
export { createVoiceoverRunner } from './voiceover-runner'
