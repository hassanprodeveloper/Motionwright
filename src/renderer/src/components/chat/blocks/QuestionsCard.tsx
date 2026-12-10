import { useState, type ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import type { ChatBlock, UserMessage } from '@shared/chat-blocks'
import { answerText, validateAnswers, type Answer, type Question } from '@shared/questions'

type Block = Extract<ChatBlock, { type: 'questions' }>
type Props = { block: Block; onSend: (message: UserMessage, mode: 'queue') => void }

const toggle = (q: Question, ids: string[], id: string): string[] =>
  ids.includes(id) ? ids.filter((x) => x !== id) : q.multiSelect ? [...ids, id] : [id]

/** AC-40: the agent's questions; answerable until answered or superseded, then a summary. */
export function QuestionsCard({ block, onSend }: Props): ReactNode {
  const [picked, setPicked] = useState<Record<string, string[]>>({})
  const [other, setOther] = useState<Record<string, string>>({})
  const isOpen = !block.answers && !block.superseded
  const answers: Answer[] = block.questions.map((q) => ({
    questionId: q.id,
    optionIds: picked[q.id] ?? [],
    ...(other[q.id]?.trim() ? { other: other[q.id] } : {}),
  }))
  const problem = validateAnswers(block.questions, answers)
  return (
    <Card>
      <Stack gap={3}>
        {block.title && <Text weight="semibold">{block.title}</Text>}
        {block.questions.map((q) => {
          const given = block.answers?.find((a) => a.questionId === q.id)
          return (
            <Stack key={q.id} gap={1.5}>
              <Text weight="medium">{q.question}</Text>
              {given ? (
                <Text type="supporting">{answerText(q, given)}</Text>
              ) : (
                <Stack direction="horizontal" gap={1.5}>
                  {q.options.map((o) => (
                    <Button
                      key={o.id}
                      label={o.label}
                      size="sm"
                      tooltip={o.reason ?? o.description}
                      isDisabled={!isOpen}
                      variant={(picked[q.id] ?? []).includes(o.id) ? 'primary' : 'secondary'}
                      onClick={() =>
                        setPicked({ ...picked, [q.id]: toggle(q, picked[q.id] ?? [], o.id) })
                      }
                    />
                  ))}
                </Stack>
              )}
              {isOpen && q.allowOther && (
                <TextInput
                  label="Something else"
                  size="sm"
                  placeholder={q.placeholder}
                  value={other[q.id] ?? ''}
                  onChange={(v) => setOther({ ...other, [q.id]: v })}
                />
              )}
            </Stack>
          )
        })}
        {block.superseded && <Text type="supporting">Replaced by newer questions.</Text>}
        {isOpen && (
          <Button
            label="Send answers"
            variant="primary"
            isDisabled={problem !== undefined}
            tooltip={problem}
            onClick={() => onSend({ kind: 'questions', questionsId: block.id, answers }, 'queue')}
          />
        )}
      </Stack>
    </Card>
  )
}
