import { useEffect, useRef, useState } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { RadioList, RadioListItem } from '@astryxdesign/core/RadioList'
import { SelectableCard } from '@astryxdesign/core/SelectableCard'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import type { Question, QuestionOption } from '@shared/questions'
import type { Draft } from '../../lib/questions-view'

const OTHER = '__other__'

type Props = {
  question: Question
  draft: Draft
  isDisabled: boolean
  /** Bumped when the user presses the number key of "Something else": focus its field. */
  focusOther: number
  onPick: (optionId: string) => void
  onToggle: (optionId: string) => void
  onOther: (text: string) => void
  /** Enter in the text field. */
  onSubmitOther: () => void
}

function Label({ option, number }: { option: QuestionOption; number: number }) {
  return (
    <Stack direction="horizontal" gap={2} vAlign="center">
      <Text type="supporting" size="sm">
        {number}
      </Text>
      <Text weight="medium">{option.label}</Text>
      {option.recommended && <Badge label="Recommended" variant="success" />}
    </Stack>
  )
}

function Detail({ option }: { option: QuestionOption }) {
  if (!option.description && !option.reason) return null
  return (
    <Stack gap={0.5}>
      {option.description && <Text type="supporting">{option.description}</Text>}
      {option.reason && (
        <Text type="supporting" color="accent">
          {option.reason}
        </Text>
      )}
    </Stack>
  )
}

/** One question: its options (radio for one answer, cards for several) and the always-there free-text answer. */
export function QuestionStep(p: Props) {
  const { question: q, draft } = p
  const [otherOn, setOtherOn] = useState(draft.other.trim().length > 0)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (p.focusOther > 0)
      box.current?.querySelector<HTMLInputElement>('input[type="text"]')?.focus()
  }, [p.focusOther])
  const input = (
    <TextInput
      label="Something else"
      isLabelHidden
      placeholder={q.placeholder ?? 'Type your own answer'}
      value={draft.other}
      isDisabled={p.isDisabled}
      onChange={(t) => {
        setOtherOn(true)
        p.onOther(t)
      }}
      onEnter={p.onSubmitOther}
    />
  )
  if (q.multiSelect)
    return (
      <div ref={box}>
        <Stack gap={2}>
          {q.options.map((o, i) => (
            <SelectableCard
              key={o.id}
              label={o.label}
              padding={3}
              isDisabled={p.isDisabled}
              isSelected={draft.optionIds.includes(o.id)}
              onChange={() => p.onToggle(o.id)}
            >
              <Stack gap={1}>
                <Label option={o} number={i + 1} />
                <Detail option={o} />
              </Stack>
            </SelectableCard>
          ))}
          {q.allowOther && input}
        </Stack>
      </div>
    )
  const value = otherOn ? OTHER : (draft.optionIds[0] ?? '')
  return (
    <div ref={box}>
      <RadioList
        label={q.question}
        isLabelHidden
        value={value}
        isDisabled={p.isDisabled}
        onChange={(v) => {
          if (v === OTHER) return setOtherOn(true)
          setOtherOn(false)
          p.onPick(v)
        }}
      >
        {q.options.map((o, i) => (
          <RadioListItem
            key={o.id}
            value={o.id}
            label={<Label option={o} number={i + 1} />}
            description={<Detail option={o} />}
          />
        ))}
        {q.allowOther && (
          <RadioListItem
            value={OTHER}
            label={<Text weight="medium">Something else</Text>}
            description={input}
          />
        )}
      </RadioList>
    </div>
  )
}
