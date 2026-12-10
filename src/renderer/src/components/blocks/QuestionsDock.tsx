import { useEffect, useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Stack, StackItem } from '@astryxdesign/core/Stack'
import { Step, Stepper } from '@astryxdesign/core/Stepper'
import { Text } from '@astryxdesign/core/Text'
import type { MessageBlock } from '@shared/blocks'
import type { Answer } from '@shared/questions'
import {
  advance,
  back,
  draftOf,
  initialState,
  keyAction,
  pickOption,
  setOther,
  skip,
  stepAnswered,
  toggleOption,
} from '../../lib/questions-view'
import type { Step as StepResult } from '../../lib/questions-view'
import { QuestionStep } from './QuestionStep'

type Block = Extract<MessageBlock, { type: 'questions' }>
type Props = { block: Block; onSubmit: (answers: Answer[]) => void }

/**
 * The agent's questions as a wizard that takes the place of the prompt box (the template's
 * dialog wizard, docked at the bottom). Every question can be skipped; there is no close button.
 */
export function QuestionsDock({ block, onSubmit }: Props) {
  const qs = block.questions
  const [state, setState] = useState(() => initialState())
  const [focusOther, setFocusOther] = useState(0)
  // The error the card had when the answers were sent; a new error means they were refused.
  const [sentAt, setSentAt] = useState<string>()
  const isSending = sentAt !== undefined && (block.error ?? '') === sentAt
  const q = qs[state.step]
  const isLast = state.step === qs.length - 1

  const run = (r: StepResult) => {
    setState(r.state)
    if (r.submit) {
      setSentAt(block.error ?? '')
      onSubmit(r.submit)
    }
  }

  useEffect(() => {
    if (isSending) return
    const onKey = (e: KeyboardEvent) => {
      const t = e.target instanceof HTMLElement ? e.target : undefined
      if (e.metaKey || e.ctrlKey || e.altKey || t?.closest('input, textarea, button')) return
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

  if (!q) return null
  const answered = stepAnswered(qs, state, state.step)
  return (
    <Card variant="muted" padding={4}>
      <Stack gap={3}>
        <Stack direction="horizontal" gap={3} vAlign="center">
          <StackItem size="fill">
            <Text type="label" weight="semibold">
              {block.title ?? 'A few choices'}
            </Text>
          </StackItem>
          {qs.length > 1 && (
            <Stepper activeStep={state.step} density="compact" label="Questions">
              {qs.map((x, i) => (
                <Step key={x.id} step={i} label={x.header} />
              ))}
            </Stepper>
          )}
        </Stack>
        <Text type="large" weight="semibold">
          {q.question}
        </Text>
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
        <Stack direction="horizontal" gap={2} vAlign="center" hAlign="end">
          {state.step > 0 && (
            <Button
              label="Back"
              variant="ghost"
              isDisabled={isSending}
              onClick={() => setState(back(state))}
            />
          )}
          <Button
            label="Skip"
            variant="secondary"
            isDisabled={isSending}
            onClick={() => run(skip(qs, state))}
          />
          {(q.multiSelect || answered) && (
            <Button
              label={isLast ? 'Done' : 'Next'}
              variant="primary"
              isDisabled={isSending || !answered}
              onClick={() => run(advance(qs, state))}
            />
          )}
        </Stack>
      </Stack>
    </Card>
  )
}
