// Adapted from Orca src/main/speech/speech-model-deletion.ts (MIT, © 2026 Lovecast Inc.).
import type { AppSettingsService } from '../boot/app-settings'
import { getCatalogModel, isLocalSpeechModel } from './catalog/models'
import type { SpeechModels } from './speech-models'
import type { SttService } from './stt-service'

export type SpeechModelDeletionErrorCode =
  'voice_model_unknown' | 'voice_model_not_deletable' | 'voice_model_in_use'

export class SpeechModelDeletionError extends Error {
  constructor(readonly code: SpeechModelDeletionErrorCode) {
    super(code)
    this.name = 'SpeechModelDeletionError'
  }
}

type DeleteLocalSpeechModelArgs = {
  settings: Pick<AppSettingsService, 'current' | 'update'>
  models: Pick<SpeechModels, 'deleteModel'>
  stt: Pick<SttService, 'prepareModelForDeletion'>
  modelId: string
}

export function getSpeechModelDeletionErrorCode(
  error: unknown,
): SpeechModelDeletionErrorCode | null {
  if (error instanceof SpeechModelDeletionError) return error.code
  if (error instanceof Error && error.message === 'voice_model_in_use') return 'voice_model_in_use'
  return null
}

/** Unloads the engine when it holds the model, deletes the files, and clears the selection if it was this one. */
export async function deleteLocalSpeechModel({
  settings,
  models,
  stt,
  modelId,
}: DeleteLocalSpeechModelArgs): Promise<void> {
  const manifest = getCatalogModel(modelId)
  if (!manifest) throw new SpeechModelDeletionError('voice_model_unknown')
  if (!isLocalSpeechModel(manifest)) throw new SpeechModelDeletionError('voice_model_not_deletable')

  await stt.prepareModelForDeletion(modelId)
  await models.deleteModel(modelId)

  if (settings.current().dictation.sttModel === modelId) {
    await settings.update({ dictation: { sttModel: '' } })
  }
}
