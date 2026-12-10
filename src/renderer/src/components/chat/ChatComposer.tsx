import type { ReactNode } from 'react'
import type { SendMode } from '@shared/blocks-stream'
import type { Element } from '@shared/elements'
import type { ComposerDraft } from '../../lib/chat/composer'
import { notImplemented } from '../../lib/sessions/not-implemented'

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
 * AC-40: Astryx ChatComposer driven by `composerView`, with W7's @-mentions (spec 053): the textarea
 * keeps the keys. It runs `useMentionPicker(elements)`: `onTextChange(text, caret)` on every change
 * and caret move, `onKey` from keydown (preventDefault when `handled`; a `picked` mention goes in via
 * `applyMention`/`addMention`), and renders `<MentionPicker items activeIndex query onPick
 * onActiveChange onClose listId />` while `state.open`, with `aria-controls`/`aria-activedescendant`
 * (`mentionOptionId`) on the textarea. Stop and "Send now" while a turn runs; mention chips for
 * `draft.mentions`.
 */
export function ChatComposer(props: Props): ReactNode {
  return notImplemented(`ChatComposer(${props.isRunning}, ${props.elements.length})`)
}
