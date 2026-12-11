import type { SendMode } from '@shared/blocks-stream'
import { UserMessage } from '@shared/chat-blocks'
import type { Mention } from '@shared/elements'
import { keepMentionsInText } from '../mentions/mention-view'

export type ComposerDraft = { text: string; mentions: Mention[]; attachmentIds: string[] }

/**
 * AC-39: a `text` UserMessage from the draft (text trimmed; mentions whose `@name` was deleted from
 * the text are dropped with W7's `keepMentionsInText`; empty `mentions`/`attachments` are left out), or the Zod refusal message when it would be empty.
 */
export function buildTextMessage(
  draft: ComposerDraft,
): { ok: true; message: UserMessage } | { ok: false; error: string } {
  const mentions = draft.mentions.length ? keepMentionsInText(draft.mentions, draft.text) : []
  const parsed = UserMessage.safeParse({
    kind: 'text',
    text: draft.text,
    ...(draft.attachmentIds.length ? { attachments: draft.attachmentIds } : {}),
    ...(mentions.length ? { mentions } : {}),
  })
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'This message cannot be sent.' }
  }
  return { ok: true, message: parsed.data }
}

export type ComposerView = {
  canSend: boolean
  /** Enter's mode: `queue` while a turn runs (and idle); `interrupt` is the "Send now" action. */
  enterMode: SendMode
  showSendNow: boolean
  showStop: boolean
  placeholder: string
}

/** AC-39: idle → "Message the agent"; running → "The agent is working. Write the next message…", Stop and Send now. */
export function composerView(input: { isRunning: boolean; draft: ComposerDraft }): ComposerView {
  const { draft, isRunning } = input
  const canSend =
    draft.text.trim().length > 0 || draft.attachmentIds.length > 0 || draft.mentions.length > 0
  return {
    canSend,
    enterMode: 'queue',
    showSendNow: isRunning,
    showStop: isRunning,
    placeholder: isRunning ? 'The agent is working. Write the next message…' : 'Message the agent',
  }
}
