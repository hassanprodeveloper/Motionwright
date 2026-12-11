// Adapted from Orca src/renderer/src/components/dictation/dictation-toasts.ts (MIT, © 2026 Lovecast Inc.).
import { Button } from '@astryxdesign/core/Button'
import type { ShowToastFn } from '@astryxdesign/core/Toast'
import { hostDictationErrorMessage } from '@shared/dictation/host-error-messages'
import { requestSettingsPanel } from '../settings-request'
import { classifyDictationStartError } from './start-error'

export function openVoiceSettings(): void {
  requestSettingsPanel('voice')
}

const openSettings = (): React.ReactNode => (
  <Button label="Open Settings" size="sm" variant="ghost" onClick={openVoiceSettings} />
)

/** Orca's sonner toasts on Astryx's `useToast`; same words. Ids replace a toast instead of stacking it. */
export function createDictationToasts(show: ShowToastFn) {
  const info = (body: string, uniqueID?: string): void => void show({ body, uniqueID })
  const error = (body: string): void => void show({ body, type: 'error' })
  const withSettings = (body: string, uniqueID?: string): void =>
    void show({ body, uniqueID, endContent: openSettings() })
  return {
    noModel: () =>
      withSettings(
        'No speech model selected. Download one in Settings > Voice.',
        'dictation-no-model',
      ),
    disabled: () =>
      withSettings(
        'Voice dictation is disabled. Enable it in Settings > Voice.',
        'dictation-disabled',
      ),
    microphoneFallback: () => info('Selected microphone unavailable. Using system default.'),
    /** The host keeps what was said up to its cap, so the caller stops normally to insert it. */
    cloudLimit: () => info('Dictation stopped at the 10-minute cloud limit.'),
    retryOverlapUnmatched: () =>
      info("Retry couldn't tell which words were already typed, so it inserted them all."),
    noSpeechDetected: () => info('No speech detected.'),
    speechError: (message: string) => error(`Speech error: ${message}`),
    microphoneDisconnected: () => info('Microphone disconnected. Dictation stopped.'),
    deleteFailed: (label: string) => error(`Failed to delete ${label}.`),
    stoppedAfterSilence: (seconds: number) => info(`Stopped after ${seconds} seconds of silence`),
    missedText: (body: string, isError: boolean, detail?: string) =>
      void show({
        body: detail ? `${body} ${detail}` : body,
        type: isError ? 'error' : 'info',
        uniqueID: 'dictation-missed-text',
      }),
    startError: (message: string) => {
      const { kind, detail } = classifyDictationStartError(message)
      const hostMessage = hostDictationErrorMessage(detail)
      if (hostMessage) error(hostMessage)
      else if (kind === 'microphone')
        error(
          'Microphone access denied. Grant access in system settings, then restart Motionwright.',
        )
      else if (kind === 'model-not-ready')
        withSettings('Speech model not ready. Download it in Settings > Voice.')
      else if (kind === 'unknown-model')
        withSettings(
          'Selected model is no longer available. Please choose another in Settings > Voice.',
        )
      else error(`Dictation failed: ${message}`)
    },
  }
}

export type DictationToasts = ReturnType<typeof createDictationToasts>
