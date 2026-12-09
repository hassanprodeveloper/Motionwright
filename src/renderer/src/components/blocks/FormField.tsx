import type { SelectorOptionData } from '@astryxdesign/core/Selector'
import { Selector, SelectorOption } from '@astryxdesign/core/Selector'
import { Stack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import type { FormField as FormFieldType } from '@shared/blocks'
import { SwatchStrip } from './SwatchStrip'

type Props = {
  field: FormFieldType
  value: string | boolean | undefined
  onChange: (v: string | boolean) => void
  /** Where a prefilled value came from ("from your brand kit"); shown under the field. */
  hint?: string
}

function Control({ field, value, onChange }: Omit<Props, 'hint'>) {
  if (field.kind === 'toggle')
    return <Switch label={field.label} value={value === true} onChange={onChange} />
  if (field.kind === 'select') {
    const swatches = new Map(field.options.map((o) => [o.value, o.swatch]))
    const preview = (o: SelectorOptionData) => {
      const swatch = swatches.get(o.value)
      return (
        <SelectorOption
          label={o.label ?? o.value}
          description={o.description}
          endContent={swatch ? <SwatchStrip swatch={swatch} /> : undefined}
        />
      )
    }
    return (
      <Selector
        label={field.label}
        options={field.options.map(({ value, label, description }) => ({
          value,
          label,
          description,
        }))}
        renderOption={preview}
        renderValue={preview}
        value={typeof value === 'string' ? value : null}
        hasClear
        onChange={(v) => onChange(v ?? '')}
      />
    )
  }
  const text = typeof value === 'string' ? value : ''
  return field.kind === 'textarea' ? (
    <TextArea label={field.label} value={text} onChange={onChange} />
  ) : (
    <TextInput label={field.label} value={text} onChange={onChange} />
  )
}

/** One editable field of a pending form card, with an optional "from ..." hint. */
export function FormField({ hint, ...rest }: Props) {
  return (
    <Stack gap={1}>
      <Control {...rest} />
      {hint && <Text type="supporting">{hint}</Text>}
    </Stack>
  )
}
