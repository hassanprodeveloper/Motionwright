import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { invoke } from '../lib/ipc'
import { useBrandSession } from '../lib/use-brand-session'
import { useChat } from '../lib/use-chat'
import { BlockView } from './blocks/BlockView'
import { KitDraftPanel } from './KitDraftPanel'

type Props = { id: string; onClose: () => void }

const nothing = (): void => undefined

/**
 * A brand kit session: the generation chat engine and its block renderers (same `chat:*` channels, scope
 * resolved in main) next to the draft panel. It is opened only from the Brands page (spec 012).
 */
export function BrandSessionPage({ id, onClose }: Props) {
  const chat = useChat(id)
  const session = useBrandSession(id, onClose)
  const [draft, setDraft] = useState('')
  const submit = () => {
    const text = draft.trim()
    if (!text) return
    setDraft('')
    void chat.send({ kind: 'text', text })
  }
  return (
    <Stack gap={4}>
      <Stack direction="horizontal" gap={2}>
        <Button label="Back to brand kits" variant="ghost" size="sm" onClick={onClose} />
        <Heading level={2}>Make a brand kit with AI</Heading>
      </Stack>
      <Grid columns={{ minWidth: 360 }} gap={4} align="start">
        <Stack gap={3}>
          {chat.blocks.map((b) => (
            <BlockView
              key={b.id}
              block={b}
              generationId={id}
              send={(m) => void chat.send(m)}
              retry={chat.retry}
              cancelRender={nothing}
              retryRender={nothing}
              onNavigate={nothing}
              onTurnOffResearch={() => void invoke('settings:setResearch', { enabled: false })}
            />
          ))}
          {chat.status === 'thinking' && <Text type="supporting">Thinking…</Text>}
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
        {session.view && (
          <KitDraftPanel
            view={session.view}
            error={session.error}
            onEdit={(patch) => void session.edit(patch)}
            onPick={(cid) => void session.pick(cid)}
            onUpload={() => void session.uploadLogo()}
            onSave={() => void session.save()}
            onDiscard={() => void session.discard()}
          />
        )}
      </Grid>
    </Stack>
  )
}
