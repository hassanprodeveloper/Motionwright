import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Icon } from '@astryxdesign/core/Icon'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ChatBlock } from '@shared/chat-blocks'
import { answerText } from '@shared/questions'
import { QuestionBubbleIcon } from '../questions/sheet-icons'

type Block = Extract<ChatBlock, { type: 'questions' }>
type Props = {
  block: Block
  /** Set while the questions sheet is closed: brings it back. */
  onOpenSheet?: () => void
}

const plural = (n: number): string => `${n} question${n === 1 ? '' : 's'}`

/**
 * AC-40: the agent's questions in the transcript. While open they are answered in the questions sheet
 * above the composer, so this is one "Awaiting user input" line; once answered, a summary.
 */
export function QuestionsCard({ block, onOpenSheet }: Props): ReactNode {
  if (!block.answers && !block.superseded)
    return (
      <Stack direction="horizontal" gap={1.5} vAlign="center">
        <Icon icon={QuestionBubbleIcon} size="sm" color="secondary" />
        <Text type="supporting">Awaiting user input:</Text>
        <Text>{plural(block.questions.length)}</Text>
        {onOpenSheet && <Button label="Answer" size="sm" variant="ghost" onClick={onOpenSheet} />}
      </Stack>
    )
  return (
    <Card variant="muted">
      <Stack gap={2}>
        {block.title && <Text weight="semibold">{block.title}</Text>}
        {block.questions.map((q) => {
          const given = block.answers?.find((a) => a.questionId === q.id)
          return (
            <Stack key={q.id} gap={0.5}>
              <Text weight="medium">{q.question}</Text>
              <Text type="supporting">{given ? answerText(q, given) : 'Not answered'}</Text>
            </Stack>
          )
        })}
        {block.superseded && <Text type="supporting">Replaced by newer questions.</Text>}
      </Stack>
    </Card>
  )
}
