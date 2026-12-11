import type { ChatLog, JobQueue } from '../harness/ports'
import { recoveryPrompt } from '../harness/turn/recovery-prompts'
import type { TurnRunnerService } from '../harness/turn/types'
import type { SessionStore } from '../sessions/store'

export const RECOVERY_NOTE = 'Carrying on after the app closed'

export type RecoveryDeps = {
  sessions: Pick<SessionStore, 'get'>
  jobs: Pick<JobQueue, 'list'>
  chat: Pick<ChatLog, 'read'>
  runner: Pick<TurnRunnerService, 'resume'>
  settings: { current: () => { continueAfterBreak: boolean } }
}

/**
 * Spec 054 AC-15, AC-18, AC-25: after boot has reset the sessions cut off by a restart (`resetIds`, status
 * `working` with nothing queued), each gets ONE `<recovery>` turn, labelled "Carrying on after the app
 * closed". Skipped when `continueAfterBreak` is off, the chat is paused, it waits to retry (its saved
 * `resumeAt` is armed by auto-retry) or boot already moved it to `needs-you`. Call once per boot; returns
 * the ids that got a turn.
 */
export async function startRecoveryTurns(
  deps: RecoveryDeps,
  resetIds: readonly string[],
): Promise<string[]> {
  if (!deps.settings.current().continueAfterBreak) return []
  const started: string[] = []
  for (const id of new Set(resetIds)) {
    const session = await deps.sessions.get(id)
    if (!session || session.status !== 'idle') continue
    if (session.state.paused || session.state.resumeAt) continue
    const jobs = await deps.jobs.list({ sessionId: id })
    const { blocks } = await deps.chat.read(id)
    const live = jobs.filter((j) =>
      ['queued', 'running', 'paused', 'interrupted'].includes(j.status),
    )
    await deps.runner.resume(id, recoveryPrompt(session, live, blocks), RECOVERY_NOTE)
    started.push(id)
  }
  return started
}
