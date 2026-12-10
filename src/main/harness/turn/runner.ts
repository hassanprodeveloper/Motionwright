import type { TurnDeps, TurnRunnerService } from './types'
import { notImplemented } from '../not-implemented'

/** Prefix of a message that interrupts a running turn (kept from spec 024). */
export const STEER_NOTE =
  '[The user sent this message while you were working. It replaces your current step; keep what you already did and follow the message.]'

/** First line of a retried turn's prompt, so a duplicate delivery reads sensibly (spec 047 AC-35). */
export const RETRY_NOTE = '(Retrying the last message after an error.)'
/** `retry` rejects with these plain messages (AC-35). */
export const NOTHING_TO_RETRY = 'Nothing to retry: the last turn did not fail.'
export const TURN_RUNNING = 'A turn is already running in this chat.'

/**
 * The turn runner (ADR 0020, 0022, 0023; spec 047 AC-16..AC-28, AC-34..AC-36). Per session at most one turn
 * runs; across sessions at most `settings.current().maxConcurrentTurns` (FIFO via `createTurnLimiter`).
 *
 * One turn: take everything waiting in the inbox → if any user message: `resetVerifyBudgets(sessionDir)` →
 * add user `text` blocks (and harness `note` blocks) → status `working` (store + `status` event +
 * `sessionsChanged`) → wait for a slot → `resolveInput` → system prompt via
 * `sessionSystemPrompt(sessionDir, () => buildSystemPrompt(catalog.packLines(), session.profile))` → bearings from a fresh
 * `sessions.get` (+ `brandSummary`, waiting jobs) → `tools.openTurn(sessionId, turnId, signal)` →
 * `engine.runTurn` (workingDir = sessionDir) → `createStreamBlocks` → on `done` save the reported engine
 * session id when it differs; on `session-lost` clear it, save a new id and run again once with it as
 * `newEngineSessionId` and `transcriptOf(chat)`; on another error add an `error` block (canRetry) → always: finish blocks, add a `turn`
 * block (done|stopped|failed), close the endpoint, release the slot, set `endStatus` (working while waited
 * jobs are pending), notify `onTurnEnd`, then start the next turn if the inbox has items. W1 is the only
 * writer of `status`/`unread` apart from W4's `markRead` and boot reset.
 * Session writes use `sessions.update`; state changes that depend on current values use its function form.
 * When the session was deleted (update throws because it is missing) every write is a no-op: no throw, no
 * status event, and the turn ends quietly.
 *
 * Chat context (AC-38..AC-40): every turn kind (send, inbox batch, interrupt, retry, resume) continues the
 * session's saved `engineSessionId`. When the session has none and `engine.capabilities.resume`, the runner
 * makes an id with `newId()`, saves it to `session.json` before `runTurn`, and passes it as
 * `newEngineSessionId`, so a cancelled, failed or crashed first turn still leaves a session to continue.
 * When the engine cannot resume, no id is passed and every turn carries `transcriptOf(chat)` instead. At most
 * one turn runs per session (the inbox), so two tabs on one session never fork the engine session.
 *
 * `send` resolves once the message is accepted (delivered or queued), never when the turn ends; `idle` waits.
 * `queue` while running: waits in the inbox (queue events). `interrupt` while running: aborts the running turn
 * and the next turn starts at once with `STEER_NOTE` + the message. `cancel`: aborts the running turn or leaves
 * the FIFO, clears the inbox, status idle. `cancelQueued`: takes back a waiting message (no-op once
 * delivered). `retry`: after a failed turn, runs the last delivered user prompt again, prefixed with
 * `RETRY_NOTE` and a newline, without a new user block; rejects with `TURN_RUNNING` while a turn runs and
 * with `NOTHING_TO_RETRY` when the last turn did not fail.
 */
export const createTurnRunner: (deps: TurnDeps) => TurnRunnerService = () =>
  notImplemented('createTurnRunner')
