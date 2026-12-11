import type { UserMessage } from '@shared/chat-blocks'
import { buildTextMessage, type ComposerDraft } from '../chat/composer'

/**
 * AC-41: the `sessions:create` input from the Home prompt box: `{ message }` when the draft builds a
 * valid text message, `{}` for "New chat" with an empty box.
 */
export function startInput(draft: ComposerDraft | null): { message?: UserMessage } {
  if (!draft) return {}
  const built = buildTextMessage(draft)
  return built.ok ? { message: built.message } : {}
}
