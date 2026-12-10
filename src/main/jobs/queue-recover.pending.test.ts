import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Job } from '@shared/jobs'
import { z } from 'zod'
import { controlledRunner, okResult, sessionA, setupQueue, spec, waitFor } from './test-kit'

const DAY = 24 * 60 * 60 * 1000

const saved = (over: Partial<Job>): Job => ({
  id: randomUUID(),
  sessionId: sessionA,
  lane: 'still',
  kind: 'test.work',
  payload: { name: 'poster' },
  label: 'Exporting poster',
  status: 'queued',
  waitedOn: true,
  createdAt: '2026-12-11T09:00:00.000Z',
  ...over,
})

describe('AC-17 recover at boot', () => {
  it('marks running jobs interrupted and restarts queued jobs oldest first', async () => {
    const runner = controlledRunner()
    const { queue, store } = await setupQueue([runner], { limits: { still: 1 } })
    const crashed = saved({ status: 'running', startedAt: '2026-12-11T09:00:05.000Z' })
    const late = saved({ createdAt: '2026-12-11T09:00:20.000Z', payload: { name: 'late' } })
    const early = saved({ createdAt: '2026-12-11T09:00:10.000Z', payload: { name: 'early' } })
    for (const j of [crashed, late, early]) await store.save(j)
    await queue.recover()
    const after = await queue.get(crashed.id)
    expect(after?.status).toBe('interrupted')
    expect(after?.endedAt).toBeDefined()
    expect(after?.error).toMatch(/closed|restart/i)
    await waitFor(() => runner.calls.length === 1)
    expect(runner.calls[0]?.payload).toMatchObject({ name: 'early' })
    runner.calls[0]?.finish(okResult())
    await waitFor(() => runner.calls.length === 2)
    expect(runner.calls[1]?.payload).toMatchObject({ name: 'late' })
  })

  it('fails queued jobs whose kind no longer exists and skips corrupt files', async () => {
    const { queue, store, dataDir } = await setupQueue([controlledRunner()])
    const orphan = saved({ kind: 'gone.away' })
    await store.save(orphan)
    await mkdir(join(dataDir, 'jobs'), { recursive: true })
    await writeFile(join(dataDir, 'jobs', `${randomUUID()}.json`), 'garbage')
    await queue.recover()
    const j = await queue.get(orphan.id)
    expect(j?.status).toBe('failed')
    expect(j?.error).toBeDefined()
  })

  it('does nothing the second time it is called', async () => {
    const runner = controlledRunner()
    const { queue, store } = await setupQueue([runner])
    await store.save(saved({}))
    await queue.recover()
    await queue.recover()
    await queue.idle()
    expect(runner.calls).toHaveLength(1)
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

describe('AC-11 a saved payload that no longer fits fails before running', () => {
  it('marks failed with a clear error and never calls the runner', async () => {
    // The schema got stricter after the job was saved (an app update between enqueue and run).
    const changed = {
      ...controlledRunner(),
      payload: z.object({ name: z.string(), size: z.number() }),
    }
    const { queue, store, clock } = await setupQueue([changed])
    const id = randomUUID()
    const createdAt = new Date(clock.now()).toISOString()
    await store.save({ ...spec(), id, status: 'queued', createdAt })
    await queue.recover()
    await waitFor(async () => (await store.get(id))?.status === 'failed')
    expect(changed.calls).toHaveLength(0)
    expect((await store.get(id))?.error).toMatch(/input/i)
  })
})
