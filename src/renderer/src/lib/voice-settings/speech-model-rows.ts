// Adapted from Orca src/renderer/src/components/settings/voice/voice-speech-model-rows.ts (MIT, © 2026 Lovecast Inc.).
import type { SpeechModelState } from '@shared/ipc/harness/contract-dictation'
import { speechModelQuality, type SpeechModelQuality } from '@shared/dictation/quality'
import { isOfferedSpeechModel } from '@shared/dictation/retirement'
import type { SpeechModelManifest } from '@shared/dictation/types'

export type SpeechModelTab = 'local' | 'cloud'

export type SpeechModelRowData = {
  manifest: SpeechModelManifest
  state: SpeechModelState | undefined
  /** null for a retired model, which is only listed so its files can be deleted. */
  quality: SpeechModelQuality | null
}

/** True while a model's files are being fetched or unpacked. */
export function isSpeechModelDownloading(state: SpeechModelState | undefined): boolean {
  return state?.status === 'downloading' || state?.status === 'extracting'
}

export function speechModelTab(manifest: SpeechModelManifest): SpeechModelTab {
  return manifest.provider === 'local' ? 'local' : 'cloud'
}

/** A tab's rows: models for the language first, then ones that can't handle it, then retired downloads. */
export function speechModelRows(
  catalog: readonly SpeechModelManifest[],
  states: readonly SpeechModelState[],
  tab: SpeechModelTab,
  language: string,
): SpeechModelRowData[] {
  const supported: SpeechModelRowData[] = []
  const unsupported: SpeechModelRowData[] = []
  const retired: SpeechModelRowData[] = []
  for (const manifest of catalog) {
    if (speechModelTab(manifest) !== tab) continue
    const state = states.find((s) => s.id === manifest.id)
    if (!isOfferedSpeechModel(manifest)) {
      // Retired models stay listed only while their files are on disk.
      if (manifest.provider === 'local' && state?.status === 'ready') {
        retired.push({ manifest, state, quality: null })
      }
      continue
    }
    const quality = speechModelQuality(manifest, language)
    ;(quality.kind === 'unsupported' ? unsupported : supported).push({ manifest, state, quality })
  }
  return [...supported, ...unsupported, ...retired]
}

const QUALITY_WORDS = ['Poor', 'Fair', 'Good', 'Very good', 'Excellent'] as const

/** The Quality cell's text. */
export function speechModelQualityText(quality: SpeechModelQuality): string {
  if (quality.kind === 'unsupported') return 'Doesn’t support your language'
  if (quality.kind === 'unmeasured') return 'Not measured'
  return QUALITY_WORDS[quality.tier - 1] ?? 'Not measured'
}

/** The state list with one model's state replaced or added (the `dictation:modelState` event). */
export function withModelState(
  states: readonly SpeechModelState[],
  next: SpeechModelState,
): SpeechModelState[] {
  return states.some((s) => s.id === next.id)
    ? states.map((s) => (s.id === next.id ? next : s))
    : [...states, next]
}
