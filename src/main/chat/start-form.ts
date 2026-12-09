import type { BrandKit } from '@shared/brand'
import type { FormField, MessageBlock } from '@shared/blocks'
import type { GenerationSettings, Kind } from '@shared/generation'
import type { DestinationPreset } from '@shared/presets/schema'
import { questionFields } from '../presets/questions'
import { listStyles } from '../knowledge'
import {
  emptyChoices,
  isValidMusic,
  isValidVoice,
  musicOptions,
  voiceOptions,
} from '../library/choices'
import type { AudioChoices } from '../library/choices'

export const START_FORM_ID = 'start-form'

/** The first message of every chat: drawn by the app, so it costs no tokens (ADR 0011). */
export const startForm = (
  choices: AudioChoices = emptyChoices,
  kits: readonly BrandKit[] = [],
  kind: Kind = 'video',
  /** The generation's preset: its questions are appended after the common fields (spec 013). */
  preset?: DestinationPreset,
  /** The kit to preselect, for an item started in a collection (spec 015). */
  defaultKitId?: string | null,
): MessageBlock => ({
  type: 'form',
  id: START_FORM_ID,
  title: 'What are we making?',
  submitLabel: 'Start planning',
  isSubmitted: false,
  fields: [
    ...(kits.length ? [kitField(kits, defaultKitId)] : []),
    {
      kind: 'textarea',
      name: 'description',
      label: 'Describe it',
      placeholder: 'A 30 second teaser for our new feature…',
    },
    {
      kind: 'select',
      name: 'style',
      label: 'Style',
      options: [
        { value: '', label: 'No preference' },
        ...fromKit(kits),
        ...listStyles().map((p) => ({
          value: p.id,
          label: p.name,
          description: p.description,
          swatch: p.swatch,
        })),
      ],
    },
    ...(kind === 'video' ? soundFields(choices, kits) : []),
    ...(preset ? questionFields(preset) : []),
  ],
})

/** Voice, music and captions are for videos only (spec 009). */
const soundFields = (choices: AudioChoices, kits: readonly BrandKit[]): FormField[] => [
  {
    kind: 'select',
    name: 'voice',
    label: 'Voice',
    options: [...voiceOptions(choices), ...fromKit(kits)],
  },
  { kind: 'select', name: 'music', label: 'Music', options: musicOptions(choices) },
  { kind: 'toggle', name: 'captions', label: 'Captions', defaultOn: true },
]

const FROM_KIT = 'brand'
const fromKit = (kits: readonly BrandKit[]): { value: string; label: string }[] =>
  kits.length ? [{ value: FROM_KIT, label: 'From brand kit' }] : []

const kitField = (kits: readonly BrandKit[], defaultKitId?: string | null): FormField => ({
  kind: 'select',
  name: 'brandKitId',
  label: 'Brand kit',
  ...(defaultKitId && kits.some((k) => k.id === defaultKitId)
    ? { defaultValue: defaultKitId }
    : {}),
  options: [
    { value: '', label: 'No brand kit' },
    ...kits.map((k) => ({
      value: k.id,
      label: k.name,
      swatch: [k.colors.primary, k.colors.secondary, k.colors.accent] as [string, string, string],
    })),
  ],
})

type Values = Record<string, string | boolean>
const text = (v: Values, k: string): string => (typeof v[k] === 'string' ? v[k] : '')

const styleOk = (id: string | null): string | null =>
  id !== null && listStyles().some((p) => p.id === id) ? id : null

/** Maps the submitted start form onto the editable settings. Unknown sound ids are dropped. */
export function settingsFromStartForm(
  current: GenerationSettings,
  v: Values,
  choices: AudioChoices = emptyChoices,
  kits: readonly BrandKit[] = [],
): GenerationSettings {
  const kit = kits.find((k) => k.id === text(v, 'brandKitId'))
  const pick = (key: 'style' | 'voice', fallback: string | null): string | null =>
    text(v, key) === FROM_KIT ? fallback : text(v, key) || null
  const voice = pick('voice', kit?.voice?.id ?? null)
  const music = v['music'] === true ? 'generated' : text(v, 'music') || null
  const voiceOk = voice !== null && isValidVoice(choices, voice)
  return {
    ...current,
    description: text(v, 'description').trim(),
    brandKitId: kit?.id ?? null,
    style: styleOk(pick('style', kit?.style ?? null)),
    voice: voiceOk ? voice : null,
    music: music !== null && isValidMusic(choices, music) ? music : null,
    captions: voiceOk && v['captions'] !== false,
  }
}
