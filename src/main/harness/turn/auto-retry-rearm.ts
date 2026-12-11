import type { ResumeAt } from '@shared/sessions'
import type { AutoRetryDeps } from './auto-retry-types'

/** The pieces of the wait controller that `rearm` needs. */
export type WaitKit = {
  deps: AutoRetryDeps
  counts: Map<string, number>
  limits: Map<string, number>
  save: (id: string, resumeAt: ResumeAt | undefined) => Promise<unknown>
  patchNotice: (id: string, noticeId: string, text: string) => Promise<unknown>
  fail: (id: string, message: string) => Promise<void>
  begin: (
    id: string,
    wait: {
      kind: ResumeAt['kind']
      at?: number
      noticeId: string
      token: string
      message: string
      limitWaits?: number
    },
    attempt: number,
  ) => Promise<void>
}

const STOPPED = 'The turn stopped while waiting.'

/**
 * Boot (spec 054 AC-16b): every session with a saved `state.resumeAt` waits again, with the same notice
 * (and Cancel token) when the chat still has it open. With `continueAfterBreak` off, or when the chat is
 * paused, the wait is dropped instead (a failed turn, as before).
 */
export async function rearmWaits(kit: WaitKit): Promise<void> {
  const { deps } = kit
  for (const session of await deps.sessions.list()) {
    const saved = session.state.resumeAt
    if (!saved) continue
    const { blocks } = await deps.chat.read(session.id)
    const open = blocks.findLast((b) => b.type === 'notice' && b.topic === 'wait' && !b.done)
    const enabled = deps.settings.current().continueAfterBreak && !session.state.paused
    if (!enabled) {
      await kit.save(session.id, undefined)
      if (open) await kit.patchNotice(session.id, open.id, 'Cancelled.')
      if (!session.state.paused) await kit.fail(session.id, STOPPED)
      continue
    }
    const token = open?.type === 'notice' && open.action ? open.action.token : deps.newId()
    kit.counts.set(session.id, saved.attempt)
    if (saved.limitWaits !== undefined) kit.limits.set(session.id, saved.limitWaits)
    const at = saved.at ? Date.parse(saved.at) : undefined
    await kit.begin(
      session.id,
      {
        kind: saved.kind,
        noticeId: open?.id ?? deps.newId(),
        token,
        message: STOPPED,
        ...(saved.limitWaits === undefined ? {} : { limitWaits: saved.limitWaits }),
        ...(at === undefined ? {} : { at }),
      },
      saved.attempt,
    )
  }
}
