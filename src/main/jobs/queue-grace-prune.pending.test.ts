import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import type { Job } from '@shared/jobs'
import { controlledRunner, sessionA, setupQueue, spec, waitFor } from './test-kit'

const DAY = 24 * 60 * 60 * 1000

describe('AC-34 a runner that ignores abort loses its slot after the grace time', () => {
  it('starts the next job in the lane after cancelGraceMs even if the runner never settles', async () => {
    const runner = controlledRunner()
    const { queue } = await setupQueue([runner], { cancelGraceMs: 50 })
    const stuck = await queue.enqueue(spec())
    await queue.enqueue(spec())
    await waitFor(() => runner.calls.length === 1)
    await queue.cancel(stuck.job.id)
    await new Promise((r) => setTimeout(r, 10))
    expect(runner.calls).toHaveLength(1)
    await waitFor(() => runner.calls.length === 2, 1000)
    expect((await queue.get(stuck.job.id))?.status).toBe('cancelled')
  })

  it('does not free the slot twice when the late runner finally settles', async () => {
    const runner = controlledRunner()
    const { queue } = await setupQueue([runner], { cancelGraceMs: 50 })
    const stuck = await queue.enqueue(spec())
    await queue.enqueue(spec())
    await queue.enqueue(spec())
    await waitFor(() => runner.calls.length === 1)
    await queue.cancel(stuck.job.id)
    await waitFor(() => runner.calls.length === 2, 1000)
    runner.calls[0]?.fail(new Error('aborted at last'))
    await new Promise((r) => setTimeout(r, 30))
    expect(runner.calls).toHaveLength(2) // still limit 1: job 3 waits for job 2
  })
})

describe('AC-35 recover prunes finished job files older than 30 days', () => {
  it('deletes old finished jobs and keeps recent and unfinished ones', async () => {
    const { queue, store, clock } = await setupQueue([controlledRunner()])
    const iso = (msAgo: number): string => new Date(clock.now() - msAgo).toISOString()
    const make = (over: Partial<Job>): Job => ({
      id: randomUUID(),
      sessionId: sessionA,
      lane: 'still',
      kind: 'test.work',
      payload: { name: 'poster' },
      label: 'Exporting poster',
      status: 'done',
      waitedOn: false,
      createdAt: iso(40 * DAY),
      ...over,
    })
    const old = make({ endedAt: iso(31 * DAY) })
    const oldFailed = make({ status: 'failed', error: 'x', endedAt: iso(45 * DAY) })
    const recent = make({ endedAt: iso(29 * DAY) })
    const oldQueued = make({ status: 'queued', createdAt: iso(40 * DAY) })
    for (const j of [old, oldFailed, recent, oldQueued]) await store.save(j)
    await queue.recover()
    expect(await store.get(old.id)).toBeUndefined()
    expect(await store.get(oldFailed.id)).toBeUndefined()
    expect(await store.get(recent.id)).toBeDefined()
    expect(await store.get(oldQueued.id)).toBeDefined()
  })
})
