import { useContext, useMemo, useState, type ReactNode } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import {
  ChatComposer as AstryxComposer,
  ChatComposerDrawer,
  ChatComposerInput,
  type ChatComposerTrigger,
} from '@astryxdesign/core/Chat'
import { Icon } from '@astryxdesign/core/Icon'
import { Stack } from '@astryxdesign/core/Stack'
import type { AttachmentRef } from '@shared/attachments'
import type { SendMode } from '@shared/blocks-stream'
import type { Element } from '@shared/elements'
import { composerView, type ComposerDraft } from '../../lib/chat/composer'
import { withMention, withPicked } from '../../lib/chat/composer-actions'
import { importVoiceover } from '../../lib/chat/voiceover-import'
import { voiceoverDropHandlers } from './voiceover-drop'
import { ChatSessionContext } from '../../lib/chat/session-context'
import { useComposerDictation } from '../../lib/dictation/use-composer-dictation'
import { invoke } from '../../lib/ipc'
import { addMention } from '../../lib/mentions/mention-view'
import { errorMessage } from '../../lib/screen-state'
import { DictationButton } from '../dictation/DictationButton'
import { DictationController } from '../dictation/DictationController'
import { mentionTrigger } from '../mentions/mention-trigger'
import { ComposerTopActions } from './ComposerTopActions'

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
 * AC-40, AC-5: Astryx ChatComposer driven by `composerView`, with W7's @-mentions (spec 053): Astryx's
 * `ChatComposerInput` keeps the keys and caret; W7's `mentionTrigger` is its `@` trigger (only while the
 * library has elements), and a picked element joins `draft.mentions` via `addMention`. The actions sit at the
 * bottom left (plus attach via `attachments:pick`, element menu) with the mention chips; attached images show in
 * the drawer. Stop and "Send now" while a turn runs. Never locked.
 *
 * Spec 060: the mic button and `DictationController` (Orca's dictation, ported) put spoken words at the
 * caret; Send while dictating waits for the last words to land.
 */
export function ChatComposer(props: Props): ReactNode {
  const { draft, isRunning, onDraftChange, onSend, onStop, elements } = props
  const sessionId = useContext(ChatSessionContext)
  const [picked, setPicked] = useState<AttachmentRef[]>([])
  const [problem, setProblem] = useState<string | null>(null)
  const view = composerView({ isRunning, draft })
  const attached = picked.filter((a) => draft.attachmentIds.includes(a.id))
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
  const { rootRef, inputRef, sendAfterDictation } = useComposerDictation<SendMode>((mode) =>
    send(mode ?? view.enterMode),
  )
  const attach = (): void => {
    if (!sessionId) return
    setProblem(null)
    invoke('attachments:pick', { sessionId }).then(
      (batch) => {
        const next = withPicked(draft, batch)
        setPicked((p) => [...p, ...batch.added])
        onDraftChange(next.draft)
        if (next.problem) setProblem(next.problem)
      },
      (e: unknown) => setProblem(errorMessage(e)),
    )
  }
  const addVoiceover = (): void => {
    setProblem(null)
    void importVoiceover(draft, (i) => invoke('elements:import', i)).then((next) => {
      onDraftChange(next.draft)
      if (next.problem) setProblem(next.problem)
    })
  }
  const detach = (id: string): void => {
    onDraftChange({ ...draft, attachmentIds: draft.attachmentIds.filter((x) => x !== id) })
    if (sessionId) {
      invoke('attachments:discard', { sessionId, attachmentId: id }).catch(() => undefined)
    }
  }
  return (
    <div
      ref={rootRef}
      className="mw-composer"
      {...voiceoverDropHandlers(draft, onDraftChange, setProblem)}
    >
      <DictationController />
      <AstryxComposer
        value={draft.text}
        onChange={(text) => onDraftChange({ ...draft, text })}
        onSubmit={() => sendAfterDictation(view.enterMode)}
        placeholder={view.placeholder}
        input={<ChatComposerInput triggers={triggers} label="Message" handleRef={inputRef} />}
        status={problem ? { type: 'warning', message: problem } : undefined}
        statusPosition="top"
        drawer={
          attached.length > 0 ? (
            <ChatComposerDrawer>
              <Stack direction="horizontal" gap={1}>
                {attached.map((a) => (
                  <Button
                    key={a.id}
                    label={`${a.name} (remove)`}
                    variant="ghost"
                    size="sm"
                    onClick={() => detach(a.id)}
                  />
                ))}
              </Stack>
            </ChatComposerDrawer>
          ) : undefined
        }
        footerActions={
          <Stack direction="horizontal" gap={1} vAlign="center">
            <ComposerTopActions
              canAttach={sessionId !== undefined}
              onAttach={attach}
              onAddVoiceover={addVoiceover}
              elements={elements}
              onMention={(e) => onDraftChange(withMention(draft, e))}
            />
            {draft.mentions.map((m) => (
              <Badge key={m.id} label={`@${m.name}`} variant="blue" />
            ))}
          </Stack>
        }
        sendActions={
          <Stack direction="horizontal" gap={1}>
            <DictationButton />
            {view.showStop && (
              <Button label="Stop" size="sm" icon={<Icon icon="stop" />} onClick={onStop} />
            )}
            {view.showStop && view.showSendNow && (
              <Button
                label="Send now"
                size="sm"
                isDisabled={!view.canSend}
                onClick={() => sendAfterDictation('interrupt')}
              />
            )}
          </Stack>
        }
      />
    </div>
  )
}
