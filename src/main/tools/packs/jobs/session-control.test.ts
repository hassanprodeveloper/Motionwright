import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { jobsContinueSession, jobsPauseSession, jobsStopSession } from './session-control'
import { fakeJobs, toolContext } from './test-kit'

const me = randomUUID()

function withControl() {
  const calls: string[] = []
  const ctx = {
    ...toolContext(me, fakeJobs([])),
    sessionControl: {
      pause: async (id: string) => void calls.push(`pause ${id}`),
      continue: async (id: string) => void calls.push(`continue ${id}`),
      stop: async (id: string) => void calls.push(`stop ${id}`),
    },
  }
  return { ctx, calls }
}

describe('AC-23 jobs_pause_session, jobs_continue_session, jobs_stop_session', () => {
  it('are not core, take no input and act on this chat only', async () => {
    const { ctx, calls } = withControl()
    for (const tool of [jobsPauseSession, jobsContinueSession, jobsStopSession]) {
      expect(tool.manifest.core).toBe(false)
      expect(tool.input.safeParse({}).success).toBe(true)
    }
    const outs = [
      await jobsPauseSession.run({}, ctx),
      await jobsContinueSession.run({}, ctx),
      await jobsStopSession.run({}, ctx),
    ]
    expect(calls).toEqual([`pause ${me}`, `continue ${me}`, `stop ${me}`])
    expect(outs.map((o) => o.status)).toEqual(['ok', 'ok', 'ok'])
  })

  it('answer with a plain error when the app has no session control', async () => {
    const out = await jobsPauseSession.run({}, toolContext(me, fakeJobs([])))
    expect(out.status).toBe('error')
  })
})
