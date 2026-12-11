// Adapted from Orca src/renderer/src/components/settings/voice/VoiceDictationSettings.tsx (MIT, © 2026 Lovecast Inc.).
import type { SpeechModelState } from '@shared/ipc/harness/contract-dictation'
import type { SpeechModelManifest } from '@shared/dictation/types'
import { isSpeechModelDownloading } from './speech-model-rows'

/** The shortcut Motionwright's dictation uses, as shown in the pane. */
export function dictationShortcutLabel(platform: string): string {
  return /^(darwin|mac)/i.test(platform) ? '⌘E' : 'Ctrl+E'
}

/** What the Dictation switch row says: what to do next, or how to dictate. */
export function dictationStatus(input: {
  enabled: boolean
  model: SpeechModelManifest | undefined
  state: SpeechModelState | undefined
  shortcut: string
}): string {
  const { enabled, model, state, shortcut } = input
  if (isSpeechModelDownloading(state)) {
    return `Works once ${model?.label ?? ''} finishes downloading.`
  }
  if (!model || state?.status !== 'ready') {
    return 'Download a speech model below to start. It runs on this computer, so your audio stays here.'
  }
  return enabled
    ? `Press ${shortcut} in any pane.`
    : `Turn on to dictate with ${shortcut} in any pane.`
}

const MODE_TEXT = {
  auto: (s: string) => `Tap ${s} to start and stop, or hold it while you talk.`,
  hold: (s: string) => `Talk while you hold ${s}.`,
  toggle: (s: string) => `Press ${s} to start, and again to stop.`,
} as const

export function dictationModeDescription(mode: keyof typeof MODE_TEXT, shortcut: string): string {
  return MODE_TEXT[mode](shortcut)
}
