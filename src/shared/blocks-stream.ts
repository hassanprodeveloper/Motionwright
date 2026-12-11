import { z } from 'zod'
import { Stamp } from './stamp'
import { AttachmentRef } from './attachments'
import { MAX_MENTIONS_PER_MESSAGE, Mention } from './elements'

/**
 * Streaming shapes of the chat (spec 024). Additive: old chats and old readers keep working.
 *
 * How a reply streams, in the order the screen sees it (`chat:event`, ids never change while the text grows):
 *  1. `block`  { type:'text', id, role:'agent', text:'', streaming:true }   (saved)
 *  2. `patch`  { text:'<all text so far>' }   many times, screen only, at most about every 50 ms, idempotent
 *  3. `patch`  { text:'<final>', streaming:false }   (saved; also sent when the turn is stopped or fails)
 * A `thinking` block streams the same way. A `tool-call` block is added when the agent starts a tool
 * (state 'running'), may get `{ detail }`, and ends with a saved patch `{ state:'done'|'failed', result }`.
 */
export const ThinkingBlock = z.object({
  type: z.literal('thinking'),
  at: Stamp,
  id: z.string().min(1),
  /** May stay empty: the model can hide its thinking text. Show "Thinking" without a body then. */
  text: z.string(),
  streaming: z.boolean().optional(),
  /** When the thinking stopped; with `at` it gives "Thought for 4s". */
  endedAt: Stamp,
})

export const ToolCallBlock = z.object({
  type: z.literal('tool-call'),
  at: Stamp,
  id: z.string().min(1),
  /** The CLI's tool-use id; one block per call. */
  toolUseId: z.string().min(1),
  /** App tool name without the MCP prefix, for example `search_web`. */
  name: z.string(),
  /** Plain label to show, for example "Searching the web". */
  label: z.string(),
  /** One short line about the input (a query, an address, a file count); never the whole input. */
  detail: z.string().optional(),
  state: z.enum(['running', 'done', 'failed']),
  /** One short line of what the tool returned (at most 400 characters). */
  result: z.string().optional(),
  /** When the tool finished; `at` is when it started. */
  endedAt: Stamp,
})

/** What the agent is doing now, for the live line under the chat; carried by `status` events as `activity`. */
export const Activity = z.object({
  kind: z.enum(['idle', 'thinking', 'writing', 'tool', 'retrying']),
  /** For example "Searching the web" or "Retrying (2 of 5)". */
  label: z.string().optional(),
  /** Messages the user sent that wait for the next turn (spec 024 queue policy). */
  queued: z.number().int().min(0),
})
export type Activity = z.infer<typeof Activity>

/** Written when a turn ends: the facts behind "Worked for 59s". Saved, so it survives a reload. */
export const TurnBlock = z.object({
  type: z.literal('turn'),
  at: Stamp,
  id: z.string().min(1),
  startedAt: z.number().int().nonnegative(),
  endedAt: z.number().int().nonnegative(),
  state: z.enum(['done', 'stopped', 'failed']),
})

/** How a message sent while Claude works is delivered (spec 024). */
export const SendMode = z.enum(['queue', 'interrupt'])
export type SendMode = z.infer<typeof SendMode>

/** A message waiting for the agent. It becomes a transcript line only when it is delivered. */
export const QueuedMessage = z.object({
  id: z.string().min(1),
  text: z.string(),
  /** When the user sent it. */
  at: z.number().int().nonnegative(),
  mode: SendMode,
  /** Images that go with it (spec 026). */
  attachments: z.array(AttachmentRef).optional(),
  /** Elements the message mentions, kept so a queued message shows and sends them (spec 050). */
  mentions: z.array(Mention).max(MAX_MENTIONS_PER_MESSAGE).optional(),
})
export type QueuedMessage = z.infer<typeof QueuedMessage>

/** One change of the queue, with the whole queue after it (so a missed event heals on the next one). */
export const QueueChange = z.object({
  op: z.enum(['queued', 'dequeued', 'cancelled']),
  item: QueuedMessage,
  /** When this change happened. */
  at: z.number().int().nonnegative(),
  queue: z.array(QueuedMessage),
})
export type QueueChange = z.infer<typeof QueueChange>

/** The running turn's clock; `endedAt` is set on the last status event of the turn. */
export const TurnClock = z.object({
  startedAt: z.number().int().nonnegative(),
  endedAt: z.number().int().nonnegative().optional(),
})
export type TurnClock = z.infer<typeof TurnClock>
