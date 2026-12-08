import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { MessageBlock } from '@shared/blocks'

type Choices = Extract<MessageBlock, { type: 'choices' }>
type Props = { block: Choices; onChoose: (selected: string[]) => void }

export function ChoicesBlock({ block, onChoose }: Props) {
  const [picked, setPicked] = useState<string[]>([])
  const done = block.selected !== undefined
  const toggle = (id: string) => {
    if (!block.allowMultiple) return onChoose([id])
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))
  }
  return (
    <Card>
      <Stack gap={3}>
        <Text>{block.prompt}</Text>
        <Stack direction="horizontal" gap={2}>
          {block.options.map((o) => (
            <Button
              key={o.id}
              label={o.label}
              isDisabled={done}
              variant={(block.selected ?? picked).includes(o.id) ? 'primary' : 'secondary'}
              onClick={() => toggle(o.id)}
            />
          ))}
        </Stack>
        {block.allowMultiple && !done && (
          <Button label="Continue" variant="primary" onClick={() => onChoose(picked)} />
        )}
      </Stack>
    </Card>
  )
}
