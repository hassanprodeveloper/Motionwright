import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import {
  ChatComposer as AstryxComposer,
  ChatComposerInput,
  type ChatComposerInputHandle,
  type ChatComposerTrigger,
} from '@astryxdesign/core/Chat'
import { Icon } from '@astryxdesign/core/Icon'
import { Stack } from '@astryxdesign/core/Stack'
import type { SendMode } from '@shared/blocks-stream'
import type { Element } from '@shared/elements'
import { composerView, type ComposerDraft } from '../../lib/chat/composer'
import { insertIntoComposer } from '../../lib/dictation/composer-insert'
import { registerDictationComposerTarget } from '../../lib/dictation/insertion-target'
import { useSendAfterDictation } from '../../lib/dictation/use-dictation-queued-send'
import { addMention } from '../../lib/mentions/mention-view'
import { DictationButton } from '../dictation/DictationButton'
import { DictationController } from '../dictation/DictationController'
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
 *
 * Spec 057: the mic button and `DictationController` (Orca's dictation, ported) put spoken words at the
 * caret; Send while dictating waits for the last words to land.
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
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<ChatComposerInputHandle>(null)
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    return registerDictationComposerTarget({
      root,
      insert: (text) => insertIntoComposer(root, inputRef.current, text),
      focusInput: () => inputRef.current?.focus(),
    })
  }, [])
  const sendAfterDictation = useSendAfterDictation<SendMode>(rootRef, (mode) =>
    send(mode ?? view.enterMode),
  )
  return (
    <div ref={rootRef}>
      <DictationController />
      <AstryxComposer
        value={draft.text}
        onChange={(text) => onDraftChange({ ...draft, text })}
        onSubmit={() => sendAfterDictation(view.enterMode)}
        placeholder={view.placeholder}
        input={<ChatComposerInput triggers={triggers} label="Message" handleRef={inputRef} />}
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
          <Stack direction="horizontal" gap={1}>
            <DictationButton />
            {view.showStop && (
              <>
                <Button label="Stop" size="sm" icon={<Icon icon="stop" />} onClick={onStop} />
                {view.showSendNow && (
                  <Button
                    label="Send now"
                    size="sm"
                    isDisabled={!view.canSend}
                    onClick={() => sendAfterDictation('interrupt')}
                  />
                )}
              </>
            )}
          </Stack>
        }
      />
    </div>
  )
}
