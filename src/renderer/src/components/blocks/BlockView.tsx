import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { MessageBlock, UserMessage } from '@shared/blocks'
import { ChoicesBlock } from './ChoicesBlock'
import { FormBlock } from './FormBlock'
import { PlanBlock } from './PlanBlock'
import { ProgressBlock } from './ProgressBlock'
import { ResearchBlock } from './ResearchBlock'
import { ResultBlock } from './ResultBlock'

type Props = {
  block: MessageBlock
  generationId: string
  currentVersionId?: string
  send: (message: UserMessage) => void
  retry: () => void
  cancelRender: () => void
  retryRender: () => void
  onNavigate: (target: 'voices' | 'music' | 'brand-kit') => void
  /** Turns web research off for this generation (the notice button). */
  onTurnOffResearch: () => void
}

export function BlockView({
  block,
  generationId,
  currentVersionId,
  send,
  retry,
  cancelRender,
  retryRender,
  onNavigate,
  onTurnOffResearch,
}: Props) {
  switch (block.type) {
    case 'text':
      return (
        <Card variant={block.role === 'user' ? 'muted' : 'default'}>
          <Text>{block.text}</Text>
        </Card>
      )
    case 'form':
      return (
        <FormBlock
          block={block}
          onSubmit={(values) => send({ kind: 'form', formId: block.id, values })}
        />
      )
    case 'choices':
      return (
        <ChoicesBlock
          block={block}
          onChoose={(selected) => send({ kind: 'choice', choicesId: block.id, selected })}
        />
      )
    case 'plan':
      return (
        <PlanBlock
          block={block}
          onDecide={(decision, note) =>
            send({ kind: 'plan-decision', planId: block.id, decision, note })
          }
        />
      )
    case 'progress':
      return <ProgressBlock block={block} onCancel={cancelRender} onRetry={retryRender} />
    case 'result':
      return (
        <ResultBlock
          block={block}
          generationId={generationId}
          currentVersionId={currentVersionId}
          onDecide={(decision, note) =>
            send({ kind: 'result-decision', resultId: block.id, decision, note })
          }
        />
      )
    case 'research':
      return (
        <ResearchBlock block={block} generationId={generationId} onTurnOff={onTurnOffResearch} />
      )
    case 'version-note':
      return (
        <Card variant="muted">
          <Text type="supporting">{block.text}</Text>
        </Card>
      )
    case 'navigation':
      return <Button label={block.label} onClick={() => onNavigate(block.target)} />
    case 'error':
      return (
        <Card variant="red">
          <Stack gap={2}>
            <Text>{block.message}</Text>
            {block.canRetry && <Button label="Retry" onClick={retry} />}
          </Stack>
        </Card>
      )
  }
}
