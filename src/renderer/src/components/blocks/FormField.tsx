import type { SelectorOptionData } from '@astryxdesign/core/Selector'
import { Selector, SelectorOption } from '@astryxdesign/core/Selector'
import { Stack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import type { FormField as FormFieldType } from '@shared/blocks'
import { VoiceSamplePicker } from '../VoiceSamplePicker'
import { optionPlayer } from '../../lib/option-preview'
import { OptionPreviewButton } from './OptionPreviewButton'
import { SwatchStrip } from './SwatchStrip'

type Props = {
  field: FormFieldType
  value: string | boolean | undefined
  onChange: (v: string | boolean) => void
}

/** One editable field of a pending form card. */
export function FormField({ field, value, onChange }: Props) {
  if (field.kind === 'toggle')
    return <Switch label={field.label} value={value === true} onChange={onChange} />
  if (field.kind === 'select') {
    const swatches = new Map(field.options.map((o) => [o.value, o.swatch]))
    const preview = (o: SelectorOptionData, withPlay = false) => {
      const swatch = swatches.get(o.value)
      const label = o.label ?? o.value
      return (
        <SelectorOption
          label={label}
          description={o.description}
          endContent={
            swatch ? (
              <SwatchStrip swatch={swatch} />
            ) : withPlay ? (
              <OptionPreviewButton value={o.value} label={label} />
            ) : undefined
          }
        />
      )
    }
    const hasSamples =
      field.name === 'voice' && field.options.some((o) => o.value.startsWith('sample:'))
    const selector = (
      <Selector
        label={field.label}
        options={field.options.map(({ value, label, description }) => ({
          value,
          label,
          description,
        }))}
        renderOption={(o) => preview(o, field.name === 'voice' || field.name === 'music')}
        renderValue={(o) => preview(o)}
        value={typeof value === 'string' ? value : null}
        hasClear
        onChange={(v) => {
          optionPlayer.stop()
          onChange(v ?? '')
        }}
      />
    )
    return hasSamples ? (
      <Stack gap={2}>
        {selector}
        <VoiceSamplePicker value={typeof value === 'string' ? value : ''} onSelect={onChange} />
      </Stack>
    ) : (
      selector
    )
  }
  const text = typeof value === 'string' ? value : ''
  return field.kind === 'textarea' ? (
    <TextArea label={field.label} value={text} onChange={onChange} />
  ) : (
    <TextInput label={field.label} value={text} onChange={onChange} />
  )
}
