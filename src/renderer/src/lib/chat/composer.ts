import type { SendMode } from '@shared/blocks-stream'
import type { UserMessage } from '@shared/chat-blocks'
import type { Mention } from '@shared/elements'
import { notImplemented } from '../sessions/not-implemented'

export type ComposerDraft = { text: string; mentions: Mention[]; attachmentIds: string[] }

/**
 * AC-39: a `text` UserMessage from the draft (text trimmed; mentions whose `@name` was deleted from
 * the text are dropped with W7's `keepMentionsInText`; empty `mentions`/`attachments` are left out), or the Zod refusal message when it would be empty.
 */
export function buildTextMessage(
  draft: ComposerDraft,
): { ok: true; message: UserMessage } | { ok: false; error: string } {
  return notImplemented(`buildTextMessage(${draft.text.length})`)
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
  return notImplemented(`composerView(${input.isRunning})`)
}
