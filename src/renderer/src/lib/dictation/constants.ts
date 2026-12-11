import { CLOUD_TRANSCRIPTION_SAMPLE_RATE } from '@shared/dictation/finish-deadlines'

/** Audio goes to the speech host as 16 kHz mono Float32 (Orca's DICTATION_SAMPLE_RATE). */
export const DICTATION_SAMPLE_RATE = CLOUD_TRANSCRIPTION_SAMPLE_RATE

/** One frame is 100 ms of audio: 1600 samples. */
export const DICTATION_FRAME_SAMPLES = DICTATION_SAMPLE_RATE / 10
