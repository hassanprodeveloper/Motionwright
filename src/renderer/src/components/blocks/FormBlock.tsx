import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { FormField, FormValues, MessageBlock } from '@shared/blocks'
import { formStatus, formSummary, groupFields } from '../../lib/chat-view'
import type { FormExtras } from '../../lib/chat-view'
import { CardShell, SummaryCard } from './CardShell'
import { FormField as Field } from './FormField'

type Form = Extract<MessageBlock, { type: 'form' }> & FormExtras
type Props = { block: Form; onSubmit: (values: FormValues) => void }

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
  const hasSources = Object.keys(block.valueSources ?? {}).length > 0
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
                  hint={block.valueSources?.[f.name]}
                  onChange={(v) => setValues((s) => ({ ...s, [f.name]: v }))}
                />
              </div>
            ))}
          </div>
        ))}
        {hasSources && <Text type="supporting">Prefilled from what we know. Change anything.</Text>}
        {block.error && <Text type="supporting">{block.error}</Text>}
        <Text type="supporting">You can also just tell Claude in the message box below.</Text>
      </Stack>
    </CardShell>
  )
}
