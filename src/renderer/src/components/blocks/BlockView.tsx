import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { MessageBlock, UserMessage } from '@shared/blocks'
import { ChoicesBlock } from './ChoicesBlock'
import { FormBlock } from './FormBlock'
import { PlanBlock } from './PlanBlock'

type Props = {
  block: MessageBlock
  send: (message: UserMessage) => void
  retry: () => void
  onNavigate: (target: 'voices' | 'music' | 'brand-kit') => void
}

export function BlockView({ block, send, retry, onNavigate }: Props) {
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
