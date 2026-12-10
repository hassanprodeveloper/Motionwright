import type { TurnDeps, TurnRunnerService } from './types'
import { notImplemented } from '../not-implemented'

/** Prefix of a message that interrupts a running turn (kept from spec 024). */
export const STEER_NOTE =
  '[The user sent this message while you were working. It replaces your current step; keep what you already did and follow the message.]'

/**
 * The turn runner (ADR 0020, 0022, 0023; spec 047 AC-16..AC-28, AC-34..AC-36). Per session at most one turn
 * runs; across sessions at most `settings.current().maxConcurrentTurns` (FIFO via `createTurnLimiter`).
 *
 * One turn: take everything waiting in the inbox → if any user message: `resetVerifyBudget(sessionDir)` →
 * add user `text` blocks (and harness `note` blocks) → status `working` (store + `status` event +
 * `sessionsChanged`) → wait for a slot → `resolveInput` → system prompt via
 * `sessionSystemPrompt(sessionDir, () => buildSystemPrompt(catalog.packLines()))` → bearings from a fresh
 * `sessions.get` (+ `brandSummary`, waiting jobs) → `tools.openTurn(sessionId, turnId, signal)` →
 * `engine.runTurn` (workingDir = sessionDir, engineSessionId from the session) → `createStreamBlocks` → on
 * `done` save engineSessionId; on `session-lost` clear it and run again once with `transcriptOf(chat)` and no
 * engineSessionId; on another error add an `error` block (canRetry) → always: finish blocks, add a `turn`
 * block (done|stopped|failed), close the endpoint, release the slot, set `endStatus` (working while waited
 * jobs are pending), notify `onTurnEnd`, then start the next turn if the inbox has items. W1 is the only
 * writer of `status`/`unread` apart from W4's `markRead` and boot reset.
 *
 * `send` resolves once the message is accepted (delivered or queued), never when the turn ends; `idle` waits.
 * `queue` while running: waits in the inbox (queue events). `interrupt` while running: aborts the running turn
 * and the next turn starts at once with `STEER_NOTE` + the message. `cancel`: aborts the running turn or leaves
 * the FIFO, clears the inbox, status idle. `cancelQueued`: takes back a waiting message (no-op once
 * delivered). `retry`: after a failed turn, runs the last delivered user prompt again without a new user
 * block; rejects when a turn runs or nothing failed.
 */
export const createTurnRunner: (deps: TurnDeps) => TurnRunnerService = () =>
  notImplemented('createTurnRunner')
