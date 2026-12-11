// Adapted from Orca src/main/speech/speech-platform-settings.ts (MIT, © 2026 Lovecast Inc.).
import type { AppSettingsService } from '../boot/app-settings'
import { SPEECH_MODEL_CATALOG } from './catalog/models'
import { getSupportedSpeechModelSelection } from './speech-platform-support'

/** Clears a saved local model on a machine with no speech-engine build; cloud selections stay. */
export async function reconcileUnsupportedSpeechSettings(
  settings: Pick<AppSettingsService, 'current' | 'update'>,
  platform: NodeJS.Platform = process.platform,
  architecture: string = process.arch,
): Promise<boolean> {
  const { sttModel } = settings.current().dictation
  const selected = getSupportedSpeechModelSelection(
    sttModel,
    SPEECH_MODEL_CATALOG,
    platform,
    architecture,
  )
  if (selected === sttModel) return false
  await settings.update({ dictation: { sttModel: selected } })
  return true
}
