import { useEffect, useState } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { MessageBlock } from '@shared/blocks'
import type { Answer } from '@shared/questions'
import {
  advance,
  back,
  draftOf,
  goTo,
  initialState,
  keyAction,
  pickOption,
  questionsStatus,
  setOther,
  stepAnswered,
  stepLabel,
  summaryRows,
  toggleOption,
} from '../../lib/questions-view'
import type { Step } from '../../lib/questions-view'
import { CardShell, SummaryCard } from './CardShell'
import { QuestionStep } from './QuestionStep'
import { StepDots } from './StepDots'

type Card = Extract<MessageBlock, { type: 'questions' }>
type Props = { block: Card; onSubmit: (answers: Answer[]) => void }

const HINT =
  'Keys 1-4 pick, Enter or Right continues, Left goes back. You can also just tell Claude in the message box below.'

/** The agent's questions as one card: a stepper with recommended options; the last answer sends it. */
export function QuestionsBlock({ block, onSubmit }: Props) {
  const qs = block.questions
  const [state, setState] = useState(() => initialState())
  const [focusOther, setFocusOther] = useState(0)
  // The error the card had when the answers were sent; a new error means they were refused.
  const [sentAt, setSentAt] = useState<string>()
  const status = questionsStatus(block)
  const isSending = sentAt !== undefined && (block.error ?? '') === sentAt
  const q = qs[state.step]
  const isLast = state.step === qs.length - 1

  const run = (r: Step) => {
    setState(r.state)
    if (r.submit) {
      setSentAt(block.error ?? '')
      onSubmit(r.submit)
    }
  }

  useEffect(() => {
    if (status !== 'pending' || isSending) return
    const onKey = (e: KeyboardEvent) => {
      const t = e.target instanceof HTMLElement ? e.target : undefined
      const busy = t?.closest('input, textarea, button, [contenteditable]')
      if (e.metaKey || e.ctrlKey || e.altKey || busy) return
      const current = qs[state.step]
      if (e.key === 'ArrowLeft') setState(back(state))
      else if (e.key === 'ArrowRight' || e.key === 'Enter') run(advance(qs, state))
      else if (current) {
        const a = keyAction(current, e.key)
        if (a?.type === 'pick') run(pickOption(qs, state, state.step, a.optionId))
        else if (a) setFocusOther((n) => n + 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (status !== 'pending')
    return (
      <SummaryCard
        eyebrow="Questions"
        title={block.title}
        status={
          status === 'answered'
            ? { label: 'Answered', variant: 'success' }
            : { label: 'Answered in chat', variant: 'info' }
        }
        rows={summaryRows(block)}
      />
    )
  if (!q) return null
  const answered = stepAnswered(qs, state, state.step)
  return (
    <CardShell
      eyebrow="Questions"
      title={block.title}
      status={
        isSending
          ? { label: 'Sending', variant: 'info' }
          : { label: 'Waiting for you', variant: 'warning' }
      }
      actions={
        <>
          {state.step > 0 && (
            <Button
              label="Back"
              variant="ghost"
              isDisabled={isSending}
              onClick={() => setState(back(state))}
            />
          )}
          {(q.multiSelect || answered) && (
            <Button
              label={isLast ? 'Done' : 'Next'}
              variant="primary"
              isDisabled={isSending || !answered}
              onClick={() => run(advance(qs, state))}
            />
          )}
        </>
      }
    >
      <Stack gap={3}>
        {qs.length > 1 && (
          <Stack direction="horizontal" gap={3} vAlign="center" hAlign="between">
            <Text type="supporting">{stepLabel(state, qs.length)}</Text>
            <StepDots
              questions={qs}
              step={state.step}
              isDisabled={isSending}
              isAnswered={(i) => stepAnswered(qs, state, i)}
              onGo={(i) => setState(goTo(qs, state, i))}
            />
          </Stack>
        )}
        <Stack direction="horizontal" gap={2} vAlign="center">
          <Badge label={q.header} variant="neutral" />
          <Text type="large" weight="semibold">
            {q.question}
          </Text>
        </Stack>
        <QuestionStep
          key={q.id}
          question={q}
          draft={draftOf(state, q)}
          isDisabled={isSending}
          focusOther={focusOther}
          onPick={(id) => run(pickOption(qs, state, state.step, id))}
          onToggle={(id) => setState(toggleOption(qs, state, state.step, id))}
          onOther={(text) => setState(setOther(qs, state, state.step, text))}
          onSubmitOther={() => run(advance(qs, state))}
        />
        {block.error && <Text color="accent">{block.error}</Text>}
        <Text type="supporting" size="sm">
          {HINT}
        </Text>
      </Stack>
    </CardShell>
  )
}
