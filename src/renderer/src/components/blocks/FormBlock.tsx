import { useState } from 'react'
import type { SelectorOptionData } from '@astryxdesign/core/Selector'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Selector, SelectorOption } from '@astryxdesign/core/Selector'
import { Stack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import type { FormField, FormValues, MessageBlock } from '@shared/blocks'
import { SwatchStrip } from './SwatchStrip'

type Form = Extract<MessageBlock, { type: 'form' }>
type Props = { block: Form; onSubmit: (values: FormValues) => void }

function Field({
  field,
  value,
  onChange,
  isDisabled,
}: {
  field: FormField
  value: string | boolean | undefined
  onChange: (v: string | boolean) => void
  isDisabled: boolean
}) {
  if (field.kind === 'toggle')
    return (
      <Switch
        label={field.label}
        value={value === true}
        onChange={onChange}
        isDisabled={isDisabled}
      />
    )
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
        isDisabled={isDisabled}
        onChange={(v) => onChange(v ?? '')}
      />
    )
  }
  const text = typeof value === 'string' ? value : ''
  return field.kind === 'textarea' ? (
    <TextArea label={field.label} value={text} onChange={onChange} isDisabled={isDisabled} />
  ) : (
    <TextInput label={field.label} value={text} onChange={onChange} isDisabled={isDisabled} />
  )
}

/** Toggles start on when asked, and a select starts on its default option. */
const initialValues = (fields: readonly FormField[]): FormValues =>
  Object.fromEntries(
    fields.flatMap((f): [string, string | boolean][] =>
      f.kind === 'toggle' && f.defaultOn
        ? [[f.name, true]]
        : f.kind === 'select' && f.defaultValue
          ? [[f.name, f.defaultValue]]
          : [],
    ),
  )

export function FormBlock({ block, onSubmit }: Props) {
  const [values, setValues] = useState<FormValues>(block.values ?? initialValues(block.fields))
  return (
    <Card>
      <Stack gap={3}>
        <Heading level={3}>{block.title}</Heading>
        {block.fields.map((f) => (
          <Field
            key={f.name}
            field={f}
            value={values[f.name]}
            isDisabled={block.isSubmitted}
            onChange={(v) => setValues((s) => ({ ...s, [f.name]: v }))}
          />
        ))}
        {block.error && !block.isSubmitted && <Text type="supporting">{block.error}</Text>}
        {block.isSubmitted ? (
          <Text type="supporting">Sent</Text>
        ) : (
          <Button label={block.submitLabel} variant="primary" onClick={() => onSubmit(values)} />
        )}
      </Stack>
    </Card>
  )
}
