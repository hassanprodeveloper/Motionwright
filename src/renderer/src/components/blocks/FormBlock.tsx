import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { FormValues, MessageBlock } from '@shared/blocks'
import { formStatus, formSummary, groupFields, initialValues } from '../../lib/chat-view'
import { CardShell, SummaryCard } from './CardShell'
import { FormField as Field } from './FormField'

type Form = Extract<MessageBlock, { type: 'form' }>
type Props = { block: Form; onSubmit: (values: FormValues) => void }

const layout = {
  brief: {
    display: 'grid',
    gap: 'var(--spacing-3)',
    gridTemplateColumns: 'repeat(auto-fit, minmax(16rem, 1fr))',
  },
  options: {
    display: 'grid',
    gap: 'var(--spacing-3)',
    gridTemplateColumns: 'repeat(auto-fit, minmax(14rem, 1fr))',
  },
  switches: { display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-4)' },
} as const

/** The start brief or any form the agent asks: fields in groups, one inline action; collapses once answered. */
export function FormBlock({ block, onSubmit }: Props) {
  const [values, setValues] = useState<FormValues>(block.values ?? initialValues(block.fields))
  const status = formStatus(block)
  if (status === 'answered-in-chat')
    return (
      <SummaryCard
        eyebrow="Brief"
        title={block.title}
        status={{ label: 'Answered in chat', variant: 'info' }}
        rows={formSummary(block)}
      />
    )
  if (status === 'sent')
    return (
      <SummaryCard
        eyebrow="Brief"
        title={block.title}
        status={{ label: 'Sent', variant: 'success' }}
        rows={formSummary(block)}
      />
    )
  return (
    <CardShell
      eyebrow="Brief"
      title={block.title}
      status={{ label: 'Waiting for you', variant: 'warning' }}
      actions={
        <Button label={block.submitLabel} variant="primary" onClick={() => onSubmit(values)} />
      }
    >
      <Stack gap={4}>
        {groupFields(block.fields).map((g) => (
          <div key={g.key} style={layout[g.key]}>
            {g.fields.map((f) => (
              // Long text spans the whole card; short fields share a row on wide cards.
              <div
                key={f.name}
                style={f.kind === 'textarea' ? { gridColumn: '1 / -1' } : undefined}
              >
                <Field
                  field={f}
                  value={values[f.name]}
                  onChange={(v) => setValues((s) => ({ ...s, [f.name]: v }))}
                />
              </div>
            ))}
          </div>
        ))}
        {block.note && <Text type="supporting">{block.note}</Text>}
        {block.error && <Text type="supporting">{block.error}</Text>}
        <Text type="supporting">You can also just tell Claude in the message box below.</Text>
      </Stack>
    </CardShell>
  )
}
