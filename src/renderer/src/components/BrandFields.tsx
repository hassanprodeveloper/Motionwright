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
  styles: readonly { id: string; name: string }[]
  onChange: (patch: Partial<KitDraft>) => void
}

/** The text, colour, style, voice and tone fields of the kit editor. Files are handled in BrandAssets. */
export function BrandFields({ draft, styles, onChange }: Props) {
  const voices = useVoices()
  return (
    <Stack gap={3}>
      <TextInput label="Name" value={draft.name} onChange={(name) => onChange({ name })} />
      {colorFields.map(({ key, label }) => (
        <ColorField
          key={key}
          label={label}
          value={draft[key]}
          onChange={(v) => onChange({ [key]: v })}
        />
      ))}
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
      <Selector
        label="Style"
        options={[
          { value: '', label: 'No style' },
          ...styles.map((s) => ({ value: s.id, label: s.name })),
        ]}
        value={draft.style}
        onChange={(style) => onChange({ style: style ?? '' })}
      />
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
