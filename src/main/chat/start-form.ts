import type { MessageBlock } from '@shared/blocks'
import type { GenerationSettings } from '@shared/generation'
import { listStyles } from '../knowledge'

export const START_FORM_ID = 'start-form'

/** The first message of every chat: drawn by the app, so it costs no tokens (ADR 0011). */
export const startForm = (): MessageBlock => ({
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
    {
      kind: 'select',
      name: 'voice',
      label: 'Voice',
      options: [
        { value: 'af_heart', label: 'Heart (default)' },
        { value: '', label: 'No voiceover' },
      ],
    },
    { kind: 'toggle', name: 'music', label: 'Add background music' },
  ],
})

type Values = Record<string, string | boolean>
const text = (v: Values, k: string): string => (typeof v[k] === 'string' ? v[k] : '')

/** Maps the submitted start form onto the editable settings. */
export function settingsFromStartForm(current: GenerationSettings, v: Values): GenerationSettings {
  return {
    ...current,
    description: text(v, 'description').trim(),
    style: listStyles().some((p) => p.id === text(v, 'style')) ? text(v, 'style') : null,
    voice: text(v, 'voice') || null,
    music: v['music'] === true ? 'generated' : null,
  }
}
