import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import type { Answer } from '@shared/questions'
import * as sheet from '../../../lib/chat/questions-sheet'
import { QuestionOptionRow } from './QuestionOptionRow'
import { PencilIcon, QuestionBubbleIcon } from './sheet-icons'

type Props = {
  block: sheet.QuestionsBlock
  onSubmit: (answers: Answer[]) => void
  /** Hides the sheet; the transcript line can bring it back. */
  onDismiss: () => void
}

const frame: CSSProperties = {
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--radius-container)',
  background: 'var(--color-background-popover)',
  overflow: 'hidden',
}
const header: CSSProperties = {
  padding: 'var(--spacing-3) var(--spacing-4)',
  background: 'var(--color-background-muted)',
  borderBottom: '1px solid var(--color-border)',
}

/**
 * The agent's questions one at a time, docked where the composer sits: header with the question,
 * "n of N", previous / next, collapse and close; numbered options (keys 1-4 pick); a typed answer; Skip.
 * A single-select pick moves on; the answers are sent once every question is picked, typed or skipped.
 */
export function QuestionsSheet({ block, onSubmit, onDismiss }: Props): ReactNode {
  const qs = block.questions
  const [state, setState] = useState(sheet.emptySheet)
  const [isCollapsed, setCollapsed] = useState(false)
  const q = qs[state.index] ?? qs[0]
  const commit = (next: sheet.SheetState): void =>
    sheet.isComplete(qs, next) ? onSubmit(sheet.buildAnswers(qs, next)) : setState(next)
  const pick = (optionId: string): void => {
    const next = sheet.choose(qs, state, optionId)
    if (q?.multiSelect) setState(next)
    else commit(next)
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const t = e.target as HTMLElement | null
      if (isCollapsed || t?.closest('input, textarea, [contenteditable="true"]')) return
      const option = q?.options[Number(e.key) - 1]
      if (option) pick(option.id)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })
  if (!q) return null
  const picked = state.picked[q.id] ?? []
  const typed = state.typed[q.id] ?? ''
  const canNext = picked.length > 0 || typed.trim().length > 0
  const next = (): void => commit(sheet.advance(qs, state))
  return (
    <div style={frame} data-questions-sheet={block.id}>
      <div style={header}>
        <Stack direction="horizontal" gap={2} vAlign="start">
          <Icon icon={QuestionBubbleIcon} color="secondary" />
          <div style={{ flex: '1 1 auto', minWidth: 0 }}>
            <Text weight="medium">{q.question}</Text>
          </div>
          <Stack direction="horizontal" gap={0.5} vAlign="center">
            <Text type="supporting" size="sm">{`${state.index + 1} of ${qs.length}`}</Text>
            <IconButton
              label="Previous question"
              size="sm"
              variant="ghost"
              icon={<Icon icon="chevronLeft" />}
              isDisabled={state.index === 0}
              onClick={() => setState(sheet.goTo(qs, state, state.index - 1))}
            />
            <IconButton
              label="Next question"
              size="sm"
              variant="ghost"
              icon={<Icon icon="chevronRight" />}
              isDisabled={state.index === qs.length - 1}
              onClick={() => setState(sheet.goTo(qs, state, state.index + 1))}
            />
            <IconButton
              label={isCollapsed ? 'Expand questions' : 'Collapse questions'}
              size="sm"
              variant="ghost"
              icon={
                <Icon icon="chevronDown" style={isCollapsed ? { rotate: '180deg' } : undefined} />
              }
              onClick={() => setCollapsed(!isCollapsed)}
            />
            <IconButton
              label="Close questions"
              size="sm"
              variant="ghost"
              icon={<Icon icon="close" />}
              onClick={onDismiss}
            />
          </Stack>
        </Stack>
      </div>
      {!isCollapsed && (
        <div style={{ padding: 'var(--spacing-4)' }}>
          <Stack gap={2}>
            {q.options.map((o, i) => (
              <QuestionOptionRow
                key={o.id}
                number={i + 1}
                option={o}
                isPicked={picked.includes(o.id)}
                onPick={() => pick(o.id)}
              />
            ))}
            {q.allowOther && (
              <TextInput
                label="Type your answer"
                isLabelHidden
                placeholder={q.placeholder ?? 'Type your answer'}
                startIcon={PencilIcon}
                value={typed}
                onChange={(v) => setState(sheet.type(qs, state, v))}
                onEnter={() => canNext && next()}
              />
            )}
            <Stack direction="horizontal" gap={2} justify="end">
              <Button label="Skip" onClick={() => commit(sheet.skip(qs, state))} />
              {canNext && <Button label="Next" variant="primary" onClick={next} />}
            </Stack>
          </Stack>
        </div>
      )}
    </div>
  )
}
