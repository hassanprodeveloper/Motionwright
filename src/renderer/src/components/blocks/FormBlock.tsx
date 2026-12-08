import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Selector } from '@astryxdesign/core/Selector'
import { Stack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import type { FormField, FormValues, MessageBlock } from '@shared/blocks'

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
  if (field.kind === 'select')
    return (
      <Selector
        label={field.label}
        options={field.options}
        value={typeof value === 'string' ? value : null}
        hasClear
        isDisabled={isDisabled}
        onChange={(v) => onChange(v ?? '')}
      />
    )
  const text = typeof value === 'string' ? value : ''
  return field.kind === 'textarea' ? (
    <TextArea label={field.label} value={text} onChange={onChange} isDisabled={isDisabled} />
  ) : (
    <TextInput label={field.label} value={text} onChange={onChange} isDisabled={isDisabled} />
  )
}

export function FormBlock({ block, onSubmit }: Props) {
  const [values, setValues] = useState<FormValues>(block.values ?? {})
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
        {block.isSubmitted ? (
          <Text type="supporting">Sent</Text>
        ) : (
          <Button label={block.submitLabel} variant="primary" onClick={() => onSubmit(values)} />
        )}
      </Stack>
    </Card>
  )
}
