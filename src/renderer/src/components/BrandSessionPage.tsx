import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { Stack } from '@astryxdesign/core/Stack'
import { TextArea } from '@astryxdesign/core/TextArea'
import { invoke } from '../lib/ipc'
import { useBrandSession } from '../lib/use-brand-session'
import { useChat } from '../lib/use-chat'
import { BlockView } from './blocks/BlockView'
import { KitDraftPanel } from './KitDraftPanel'
import { PageHeader } from './PageHeader'
import { GeneratingState } from './states/GeneratingState'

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
      <PageHeader
        title="Make a brand kit with AI"
        actions={<Button label="Back to brand kits" variant="ghost" onClick={onClose} />}
      />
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
              cancelVoiceover={nothing}
              retryRender={nothing}
              onNavigate={nothing}
              onTurnOffResearch={() => void invoke('settings:setResearch', { enabled: false })}
            />
          ))}
          {chat.status === 'thinking' && (
            <GeneratingState
              label="Claude is working on it…"
              detail="You can cancel at any time."
            />
          )}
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
