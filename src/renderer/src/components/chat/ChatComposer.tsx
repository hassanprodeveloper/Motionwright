import { useMemo, type ReactNode } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import {
  ChatComposer as AstryxComposer,
  ChatComposerInput,
  type ChatComposerTrigger,
} from '@astryxdesign/core/Chat'
import { Icon } from '@astryxdesign/core/Icon'
import { Stack } from '@astryxdesign/core/Stack'
import type { SendMode } from '@shared/blocks-stream'
import type { Element } from '@shared/elements'
import { composerView, type ComposerDraft } from '../../lib/chat/composer'
import { addMention } from '../../lib/mentions/mention-view'
import { mentionTrigger } from '../mentions/mention-trigger'

type Props = {
  draft: ComposerDraft
  isRunning: boolean
  onDraftChange: (draft: ComposerDraft) => void
  /** Called with the built message's mode: Enter → queue, "Send now" → interrupt. */
  onSend: (mode: SendMode) => void
  onStop: () => void
  /** Library elements for @-mentions (`elements:list`, refreshed on `elements:changed`). */
  elements: readonly Element[]
}

/**
 * AC-40: Astryx ChatComposer driven by `composerView`, with W7's @-mentions (spec 053): Astryx's
 * `ChatComposerInput` keeps the keys and caret; W7's `mentionTrigger` is its `@` trigger (only while the
 * library has elements), and a picked element joins `draft.mentions` via `addMention`. Stop and
 * "Send now" while a turn runs; mention chips for `draft.mentions`. Never locked.
 */
export function ChatComposer(props: Props): ReactNode {
  const { draft, isRunning, onDraftChange, onSend, onStop, elements } = props
  const view = composerView({ isRunning, draft })
  const triggers = useMemo<ChatComposerTrigger[]>(
    () =>
      elements.length === 0
        ? []
        : [
            mentionTrigger({
              getElements: () => elements,
              onPick: (m) => onDraftChange({ ...draft, mentions: addMention(draft.mentions, m) }),
            }),
          ],
    [elements, draft, onDraftChange],
  )
  const send = (mode: SendMode): void => {
    if (view.canSend) onSend(mode)
  }
  return (
    <AstryxComposer
      value={draft.text}
      onChange={(text) => onDraftChange({ ...draft, text })}
      onSubmit={() => send(view.enterMode)}
      placeholder={view.placeholder}
      input={<ChatComposerInput triggers={triggers} label="Message" />}
      headerActions={
        draft.mentions.length > 0 ? (
          <Stack direction="horizontal" gap={1}>
            {draft.mentions.map((m) => (
              <Badge key={m.id} label={`@${m.name}`} variant="blue" />
            ))}
          </Stack>
        ) : undefined
      }
      sendActions={
        view.showStop ? (
          <Stack direction="horizontal" gap={1}>
            <Button label="Stop" size="sm" icon={<Icon icon="stop" />} onClick={onStop} />
            {view.showSendNow && (
              <Button
                label="Send now"
                size="sm"
                isDisabled={!view.canSend}
                onClick={() => send('interrupt')}
              />
            )}
          </Stack>
        ) : undefined
      }
    />
  )
}
