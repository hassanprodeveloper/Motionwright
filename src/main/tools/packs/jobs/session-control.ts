import { z } from 'zod'
import { ToolManifest } from '@shared/tools/manifest'
import type { ToolOutcome } from '@shared/tools/manifest'
import { defineTool } from '../../types'
import type { ToolContext } from '../../types'

const NoInput = z.object({})

const manifest = (
  name: string,
  label: string,
  summary: string,
  description: string,
  keywords: string[],
  examples: string[],
) =>
  ToolManifest.parse({
    name,
    pack: 'jobs',
    version: '1.0.0',
    label,
    summary,
    description,
    keywords,
    examples,
    core: false,
    risk: 'local',
  })

type Action = 'pause' | 'continue' | 'stop'

/** Runs one session action through `ctx.sessionControl`; an app without it says so plainly. */
const act = async (ctx: ToolContext, action: Action, done: string): Promise<ToolOutcome> => {
  if (!ctx.sessionControl)
    return { status: 'error', error: 'Pause and continue are not available here.' }
  await ctx.sessionControl[action](ctx.session.id)
  return { status: 'ok', summary: done, handles: [] }
}

export const jobsPauseSession = defineTool({
  manifest: manifest(
    'jobs_pause_session',
    'Pausing this chat',
    'Pause this chat when the user says pause, hold on or stop for now: queued jobs are held and no automatic turn runs.',
    'Pauses this chat. Queued jobs are held in place, a long job that can resume stops at its next part and keeps what it finished, and automatic waits and retries stop. Nothing starts by itself until the user says continue. Use it when the user says "pause", "hold on", "stop for now" or "wait". Finish your reply in one short line: the turn ends right after this call.',
    ['pause', 'hold', 'wait', 'stop for now', 'freeze', 'queue', 'jobs'],
    ['pause everything', 'stop for now, I will be back later', 'hold on a moment'],
  ),
  input: NoInput,
  run: (_input, ctx) =>
    act(ctx, 'pause', 'Paused. Queued jobs are held; say continue to carry on.'),
})

export const jobsContinueSession = defineTool({
  manifest: manifest(
    'jobs_continue_session',
    'Continuing this chat',
    'Continue a paused chat when the user says continue or carry on: held jobs are released and the work picks up.',
    'Continues a paused chat. Held jobs are released in their original order and one new turn starts with a <resumed> message holding the plan and what was held; carry on from the first unchecked plan step. Use it when the user says "continue", "carry on", "resume" or "go on" after a pause. End your turn right after this call; the new turn does the work.',
    ['continue', 'carry on', 'resume', 'go on', 'unpause', 'jobs'],
    ['continue', 'carry on where you stopped', 'ok resume the work'],
  ),
  input: NoInput,
  run: (_input, ctx) => act(ctx, 'continue', 'Continuing. A new turn picks up the work.'),
})

export const jobsStopSession = defineTool({
  manifest: manifest(
    'jobs_stop_session',
    'Stopping this chat’s work',
    'Stop all of this chat’s jobs and waits when the user wants everything cancelled; finished parts are kept.',
    'Cancels every queued and running job of this chat and any waiting retry. Finished parts (for example voiceover chunks) are kept, so continuing later can reuse them. This is different from pausing: nothing stays held. Use it only when the user wants the work dropped ("stop everything", "cancel all of it"). End your turn right after this call.',
    ['stop everything', 'cancel all', 'cancel everything', 'drop it', 'jobs', 'abort all'],
    ['stop everything you are doing', 'cancel all the jobs in this chat'],
  ),
  input: NoInput,
  run: (_input, ctx) =>
    act(ctx, 'stop', 'Stopped. Jobs and waits are cancelled; finished parts are kept.'),
})
