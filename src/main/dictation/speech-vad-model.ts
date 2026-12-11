// Adapted from Orca src/main/speech/speech-vad-model.ts (MIT, © 2026 Lovecast Inc.).
import { statSync } from 'node:fs'
import { join } from 'node:path'
import { SILERO_VAD_MODEL } from './catalog/silero'
import type { SpeechModels } from './speech-models'

/** Fetch the VAD for later dictations; until it lands, offline text arrives at stop as before. */
export function downloadSileroVadInBackground(models: Pick<SpeechModels, 'downloadModel'>): void {
  models.downloadModel(SILERO_VAD_MODEL.id).catch((error: unknown) => {
    console.warn('[speech] Silero VAD download failed:', error)
  })
}

// Settings never lists the VAD, so once its file is in place it stays; only a new models folder rechecks.
let verifiedVadPath: string | undefined

function placedSileroVadPath(models: Pick<SpeechModels, 'getModelDir'>): string | undefined {
  const [file] = SILERO_VAD_MODEL.downloadFiles
  const path = join(models.getModelDir(SILERO_VAD_MODEL.id), file.name)
  if (path === verifiedVadPath) {
    return path
  }
  try {
    if (statSync(path).size === file.sizeBytes) {
      verifiedVadPath = path
      return path
    }
  } catch {
    // Not downloaded yet, e.g. the model came before VAD support.
  }
  return undefined
}

/** Whether a model-state change for `modelId` means the Silero VAD file is now in place. */
export function sileroVadLanded(
  models: Pick<SpeechModels, 'getModelDir'>,
  modelId: string,
): boolean {
  return modelId === SILERO_VAD_MODEL.id && placedSileroVadPath(models) !== undefined
}

/** The downloaded Silero VAD file; when it's missing, starts fetching it and returns undefined. */
export function sileroVadModelPath(
  models: Pick<SpeechModels, 'downloadModel' | 'getModelDir'>,
): string | undefined {
  const path = placedSileroVadPath(models)
  if (!path) {
    downloadSileroVadInBackground(models)
  }
  return path
}
