import type { FormField, MessageBlock } from '@shared/blocks'
import type { GenerationSettings, Kind } from '@shared/generation'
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
  kind: Kind = 'video',
): MessageBlock => ({
  type: 'form',
  id: START_FORM_ID,
  title: 'What are we making?',
  submitLabel: 'Start planning',
  isSubmitted: false,
  fields: [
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
        ...listStyles().map((p) => ({
          value: p.id,
          label: p.name,
          description: p.description,
          swatch: p.swatch,
        })),
      ],
    },
    ...(kind === 'video' ? soundFields(choices) : []),
  ],
})

/** Voice, music and captions are for videos only (spec 009). */
const soundFields = (choices: AudioChoices): FormField[] => [
  { kind: 'select', name: 'voice', label: 'Voice', options: voiceOptions(choices) },
  { kind: 'select', name: 'music', label: 'Music', options: musicOptions(choices) },
  { kind: 'toggle', name: 'captions', label: 'Captions', defaultOn: true },
]

type Values = Record<string, string | boolean>
const text = (v: Values, k: string): string => (typeof v[k] === 'string' ? v[k] : '')

/** Maps the submitted start form onto the editable settings. Unknown sound ids are dropped. */
export function settingsFromStartForm(
  current: GenerationSettings,
  v: Values,
  choices: AudioChoices = emptyChoices,
): GenerationSettings {
  const voice = text(v, 'voice') || null
  const music = v['music'] === true ? 'generated' : text(v, 'music') || null
  const voiceOk = voice !== null && isValidVoice(choices, voice)
  return {
    ...current,
    description: text(v, 'description').trim(),
    style: listStyles().some((p) => p.id === text(v, 'style')) ? text(v, 'style') : null,
    voice: voiceOk ? voice : null,
    music: music !== null && isValidMusic(choices, music) ? music : null,
    captions: voiceOk && v['captions'] !== false,
  }
}
