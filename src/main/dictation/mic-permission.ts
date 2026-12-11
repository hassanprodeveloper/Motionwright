// Adapted from the macOS microphone check in Orca src/main/ipc/speech.ts (MIT, © 2026 Lovecast Inc.).
import type { MicPermission } from '@shared/ipc/harness/contract-dictation'

/** The part of Electron's `systemPreferences` the check uses, so tests pass a fake. */
export type MediaAccess = {
  getMediaAccessStatus: (media: 'microphone') => string
  askForMediaAccess: (media: 'microphone') => Promise<boolean>
}

export type MicAccess = {
  /** Asks for the microphone when macOS has not decided yet; elsewhere reports `unsupported`. */
  request: () => Promise<MicPermission>
}

const PRIVACY_MICROPHONE_URL =
  'x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone'

export function createMicAccess(
  access: MediaAccess,
  openSettings: (url: string) => Promise<void>,
  platform: string = process.platform,
): MicAccess {
  return {
    request: async () => {
      // Chromium hands back silent streams on macOS without TCC permission, so ask before capture.
      if (platform !== 'darwin') return { status: 'unsupported' }
      const status = access.getMediaAccessStatus('microphone')
      if (status === 'granted') return { status: 'granted' }
      if (status === 'not-determined') {
        return (await access.askForMediaAccess('microphone'))
          ? { status: 'granted' }
          : { status: 'denied' }
      }
      // Refused before: macOS never asks again, so send the user to the switch.
      await openSettings(PRIVACY_MICROPHONE_URL).catch(() => undefined)
      return { status: 'denied', openedSystemSettings: true }
    },
  }
}

/** The error a start raises when the microphone was refused. */
export const MIC_DENIED_ERROR =
  'Microphone access not granted. Allow Motionwright in System Settings > Privacy & Security > Microphone, then try again.'
