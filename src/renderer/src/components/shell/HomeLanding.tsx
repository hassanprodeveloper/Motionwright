import type { ReactNode } from 'react'
import type { UserMessage } from '@shared/chat-blocks'
import type { Element } from '@shared/elements'
import type { SessionSummary } from '@shared/sessions'
import { notImplemented } from '../../lib/sessions/not-implemented'

type Props = {
  /** Already cut to the recent list (recentSessions). */
  recent: SessionSummary[]
  onStart: (input: { message?: UserMessage }) => void
  onOpen: (id: string) => void
  /** Library elements; the prompt box is a ChatComposer, so @-mentions work as in a chat. */
  elements: readonly Element[]
}

/**
 * AC-41: the new-chat landing: heading "What do you want to make?", a prompt box (Enter calls
 * `onStart(startInput(draft))`) and a "Recent" list of session titles with status, or no list when empty.
 */
export function HomeLanding(props: Props): ReactNode {
  return notImplemented(`HomeLanding(${props.recent.length})`)
}
