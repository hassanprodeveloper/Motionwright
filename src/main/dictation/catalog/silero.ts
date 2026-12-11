// Adapted from Orca src/main/speech/model-download-catalog.ts (MIT, © 2026 Lovecast Inc.).
import type { SpeechModelDownloadFile } from '@shared/dictation/types'

const file: SpeechModelDownloadFile = {
  name: 'silero-vad-v6.2-F32.gguf',
  url: 'https://huggingface.co/handy-computer/silero-vad-v6.2-gguf/resolve/97bbd75179f535e4708bccdf61e9278b8b60dfc7/silero-vad-v6.2-F32.gguf?download=true',
  sizeBytes: 1_241_056,
  sha256: '0d871a800c420fdd5d1b17a3aea4296d1c39608f0ff4a9295eb76457eb1c88e6',
}

/** Silero VAD (MIT), which transcribe-cpp uses to find pauses; a helper download, never a dictation model. */
export const SILERO_VAD_MODEL = {
  id: 'silero-vad-v6.2',
  provider: 'local',
  downloadFiles: [file],
  sizeBytes: file.sizeBytes,
} as const
