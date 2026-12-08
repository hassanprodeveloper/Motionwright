import { useEffect, useState } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { DESTINATIONS } from '@shared/generation'
import type { Generation } from '@shared/generation'
import { invoke } from '../lib/ipc'
import { kindLabel } from '../lib/start-view'
import { useChat } from '../lib/use-chat'
import { BlockView } from './blocks/BlockView'

type Props = {
  id: string
  onBack: () => void
  onNavigate: (target: 'voices' | 'music' | 'brand-kit') => void
}

export function ChatPage({ id, onBack, onNavigate }: Props) {
  const chat = useChat(id)
  const [generation, setGeneration] = useState<Generation | null>(null)
  const [draft, setDraft] = useState('')
  useEffect(() => {
    void invoke('generations:get', { id }).then(setGeneration)
  }, [id])

  const submit = () => {
    const text = draft.trim()
    if (!text) return
    setDraft('')
    void chat.send({ kind: 'text', text })
  }
  const destination = DESTINATIONS.find((d) => d.id === generation?.destination)

  return (
    <Stack gap={4}>
      <Stack direction="horizontal" gap={2}>
        <Button label="Back" variant="ghost" size="sm" onClick={onBack} />
        <Heading level={2}>{generation?.title ?? ''}</Heading>
        {generation && <Badge label={kindLabel(generation.kind)} />}
        {destination && <Badge label={destination.label} />}
      </Stack>
      <Stack gap={3}>
        {chat.blocks.map((b) => (
          <BlockView
            key={b.id}
            block={b}
            generationId={id}
            send={(m) => void chat.send(m)}
            retry={chat.retry}
            cancelRender={chat.cancelRender}
            retryRender={chat.retryRender}
            onNavigate={onNavigate}
          />
        ))}
        {chat.status === 'thinking' && <Text type="supporting">Thinking…</Text>}
      </Stack>
      <Stack gap={2}>
        <TextArea label="Message" value={draft} onChange={setDraft} rows={2} />
        <Stack direction="horizontal" gap={2}>
          <Button
            label="Send"
            variant="primary"
            isDisabled={chat.status === 'thinking' || !draft.trim()}
            onClick={submit}
          />
          {chat.status === 'thinking' && <Button label="Cancel" onClick={chat.cancel} />}
        </Stack>
      </Stack>
    </Stack>
  )
}
