import type { CSSProperties, ReactNode } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { QuestionOption } from '@shared/questions'

type Props = { number: number; option: QuestionOption; isPicked: boolean; onPick: () => void }

const row = (isPicked: boolean): CSSProperties => ({
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--spacing-3)',
  width: '100%',
  padding: 'var(--spacing-3)',
  textAlign: 'left',
  cursor: 'pointer',
  font: 'inherit',
  color: 'inherit',
  background: 'var(--color-background-muted)',
  border: `1px solid ${isPicked ? 'var(--color-accent)' : 'transparent'}`,
  borderRadius: 'var(--radius-element)',
})

const badge: CSSProperties = {
  flex: 'none',
  display: 'grid',
  placeItems: 'center',
  minWidth: '1.5rem',
  height: '1.5rem',
  borderRadius: 'var(--radius-inner)',
  border: '1px solid var(--color-border-emphasized)',
}

/** One numbered answer in the questions sheet: number box, label (+ Recommended badge) and a supporting line. */
export function QuestionOptionRow({ number, option, isPicked, onPick }: Props): ReactNode {
  const detail = [option.description, option.recommended ? option.reason : undefined]
    .filter(Boolean)
    .join(' · ')
  return (
    <button
      type="button"
      data-option={option.id}
      aria-pressed={isPicked}
      style={row(isPicked)}
      onClick={onPick}
    >
      <span style={badge}>
        <Text size="sm" type="supporting">
          {String(number)}
        </Text>
      </span>
      <Stack gap={0.5}>
        <Stack direction="horizontal" gap={2} vAlign="center" wrap="wrap">
          <Text weight="medium">{option.label}</Text>
          {option.recommended && <Badge label="Recommended" variant="orange" />}
        </Stack>
        {detail && <Text type="supporting">{detail}</Text>}
      </Stack>
    </button>
  )
}
