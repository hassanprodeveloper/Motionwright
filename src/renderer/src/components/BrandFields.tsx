import { Selector } from '@astryxdesign/core/Selector'
import { Stack } from '@astryxdesign/core/Stack'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import { colorFields, voiceUnavailable } from '../lib/brand-view'
import type { KitDraft } from '../lib/brand-view'
import { useVoices } from '../lib/use-voices'
import { voiceChoiceOptions } from '../lib/voices-view'
import { ColorField } from './ColorField'
import { VoiceSamplePicker } from './VoiceSamplePicker'

type Props = {
  draft: KitDraft
  onChange: (patch: Partial<KitDraft>) => void
}

/** Step 1: the name and the motion style. */
export function BasicsFields({
  draft,
  styles,
  onChange,
}: Props & { styles: readonly { id: string; name: string }[] }) {
  return (
    <Stack gap={4}>
      <TextInput label="Name" value={draft.name} onChange={(name) => onChange({ name })} />
      <Selector
        label="Style"
        options={[
          { value: '', label: 'No style' },
          ...styles.map((s) => ({ value: s.id, label: s.name })),
        ]}
        value={draft.style}
        onChange={(style) => onChange({ style: style ?? '' })}
      />
    </Stack>
  )
}

/** Step 2: the five colours. */
export function ColourFields({ draft, onChange }: Props) {
  return (
    <Stack gap={4}>
      {colorFields.map(({ key, label }) => (
        <ColorField
          key={key}
          label={label}
          value={draft[key]}
          onChange={(v) => onChange({ [key]: v })}
        />
      ))}
    </Stack>
  )
}

/** Step 3: heading and body font names. */
export function FontFields({ draft, onChange }: Props) {
  return (
    <Stack gap={4}>
      <TextInput
        label="Heading font"
        value={draft.headingFamily}
        description="A font name on this computer, or the family of the font file you upload."
        onChange={(headingFamily) => onChange({ headingFamily })}
      />
      <TextInput
        label="Body font"
        value={draft.bodyFamily}
        onChange={(bodyFamily) => onChange({ bodyFamily })}
      />
    </Stack>
  )
}

/** Step 4: the narration voice and the tone of voice. */
export function VoiceFields({ draft, onChange }: Props) {
  const voices = useVoices()
  return (
    <Stack gap={4}>
      <Selector
        label="Voice"
        options={voiceChoiceOptions(draft.voiceId, voices.data.uploads)}
        value={draft.voiceId}
        onChange={(voiceId) => onChange({ voiceId: voiceId ?? '' })}
      />
      <VoiceSamplePicker
        value={draft.voiceId}
        isUnavailable={voiceUnavailable(draft)}
        onSelect={(voiceId) => onChange({ voiceId })}
      />
      <TextArea
        label="Tone of voice"
        value={draft.tone}
        onChange={(tone) => onChange({ tone })}
        description="Up to 200 characters. The agent follows it in all text."
      />
    </Stack>
  )
}
