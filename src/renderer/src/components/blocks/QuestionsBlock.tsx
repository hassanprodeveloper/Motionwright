import type { MessageBlock } from '@shared/blocks'
import { questionsStatus, summaryRows } from '../../lib/questions-view'
import { SummaryCard } from './CardShell'

type Props = { block: Extract<MessageBlock, { type: 'questions' }> }

/** What stays in the conversation: nothing while the questions are open (the dock asks them), then the answers. */
export function QuestionsBlock({ block }: Props) {
  const status = questionsStatus(block)
  if (status === 'pending') return null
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
}
