import type { UserMessage } from '@shared/chat-blocks'
import type { ComposerDraft } from '../chat/composer'
import { notImplemented } from './not-implemented'

/**
 * AC-41: the `sessions:create` input from the Home prompt box: `{ message }` when the draft builds a
 * valid text message, `{}` for "New chat" with an empty box.
 */
export function startInput(draft: ComposerDraft | null): { message?: UserMessage } {
  return notImplemented(`startInput(${draft?.text.length ?? 0})`)
}
