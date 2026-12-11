// Adapted from Orca src/main/speech/speech-model-warmup.ts (MIT, © 2026 Lovecast Inc.).
import type { AppSettingsService } from '../boot/app-settings'
import { voiceModelUnloadDelayMs } from '@shared/dictation/unload'
import type { SttService } from './stt-service'

/**
 * Keeps the selected on-device model loaded while dictation is on, so the first dictation does not wait for
 * it. Returns a call that re-warms it when the user is likely to dictate (a window focus).
 */
export function startSpeechModelWarmup(
  settings: Pick<AppSettingsService, 'current' | 'onChange'>,
  stt: Pick<
    SttService,
    'unloadIdleModel' | 'unloadModelWhenIdle' | 'setIdleUnloadDelay' | 'prewarm'
  >,
): () => void {
  let speechGpu = settings.current().dictation.speechGpu
  let lastSeen = JSON.stringify(settings.current().dictation)
  // A settings change retries a model that failed to load; a window focus does not.
  const sync = (retryFailed: boolean): void => {
    const voice = settings.current().dictation
    if (!voice.enabled || !voice.sttModel) {
      void stt.unloadIdleModel()
      return
    }
    stt.setIdleUnloadDelay(voiceModelUnloadDelayMs(voice))
    const prewarm = (): void => {
      const current = settings.current().dictation
      if (current.enabled && current.sttModel) {
        void stt.prewarm(current.sttModel, current.dictationLanguage, retryFailed)
      }
    }
    // A loaded recognizer keeps the GPU choice it started with; reload it once no dictation uses it.
    if (voice.speechGpu !== speechGpu) {
      speechGpu = voice.speechGpu
      void stt.unloadModelWhenIdle().then(prewarm)
    } else {
      prewarm()
    }
  }
  settings.onChange((next) => {
    const serialized = JSON.stringify(next.dictation)
    if (serialized === lastSeen) return
    lastSeen = serialized
    sync(true)
  })
  sync(true)
  return () => sync(false)
}
