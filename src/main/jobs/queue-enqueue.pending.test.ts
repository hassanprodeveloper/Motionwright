import { randomUUID } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { Job, MAX_PENDING_JOBS_PER_SESSION } from '@shared/jobs'
import { JobQueueError } from './errors'
import { controlledRunner, sessionA, sessionB, setupQueue, spec } from './test-kit'

describe('AC-1 enqueue saves a job and returns its id and position', () => {
  it('writes <data>/jobs/<id>.json with the spec fields and clock time', async () => {
    const runner = controlledRunner()
    const { queue, dataDir, clock } = await setupQueue([runner])
    const { job, position } = await queue.enqueue(spec())
    expect(Job.parse(job)).toEqual(job)
    expect(job).toMatchObject({
      sessionId: sessionA,
      lane: 'still',
      kind: 'test.work',
      label: 'Exporting poster',
      waitedOn: true,
    })
    expect(job.createdAt).toBe(new Date(clock.now()).toISOString())
    expect(position).toBe(0)
    const saved: unknown = JSON.parse(
      await readFile(join(dataDir, 'jobs', `${job.id}.json`), 'utf8'),
    )
    expect(saved).toMatchObject({ id: job.id, kind: 'test.work' })
    expect((await readdir(join(dataDir, 'jobs'))).some((f) => f.endsWith('.tmp'))).toBe(false)
  })

  it('cuts a label longer than 120 characters', async () => {
    const { queue } = await setupQueue([controlledRunner()])
    const { job } = await queue.enqueue(spec({ label: 'Rendering '.repeat(30) }))
    expect(job.label.length).toBeLessThanOrEqual(120)
    expect(job.label.startsWith('Rendering')).toBe(true)
  })

  it('gives each job a new uuid', async () => {
    const { queue } = await setupQueue([controlledRunner()])
    const a = await queue.enqueue(spec())
    const b = await queue.enqueue(spec())
    expect(a.job.id).not.toBe(b.job.id)
  })
})

describe('AC-2 enqueue refuses bad specs and saves nothing', () => {
  const refused = async (over: Parameters<typeof spec>[0], code: string) => {
    const { queue, store } = await setupQueue([controlledRunner()])
    const err = await queue.enqueue(spec(over)).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(JobQueueError)
    expect((err as JobQueueError).code).toBe(code)
    expect(await store.list()).toEqual([])
  }
  it('unknown kind', () => refused({ kind: 'nope.nothing' }, 'unknown-kind'))
  it('lane that does not match the runner', () => refused({ lane: 'render' }, 'lane-mismatch'))
  it('payload that fails the runner schema', () =>
    refused({ payload: { name: '' } }, 'invalid-payload'))
})

describe('AC-3 per-session pending cap', () => {
  it(`refuses job ${MAX_PENDING_JOBS_PER_SESSION + 1} of one chat with a clear error`, async () => {
    const { queue } = await setupQueue([controlledRunner()])
    for (let i = 0; i < MAX_PENDING_JOBS_PER_SESSION; i++) await queue.enqueue(spec())
    const err = await queue.enqueue(spec()).catch((e: unknown) => e)
    expect((err as JobQueueError).code).toBe('pending-cap')
    expect((err as Error).message).toContain(String(MAX_PENDING_JOBS_PER_SESSION))
    expect((err as Error).message).toMatch(/cancel/i)
  })

  it('does not count other chats or finished jobs', async () => {
    const runner = controlledRunner()
    const { queue } = await setupQueue([runner])
    for (let i = 0; i < MAX_PENDING_JOBS_PER_SESSION; i++) await queue.enqueue(spec())
    await expect(queue.enqueue(spec({ sessionId: sessionB }))).resolves.toBeDefined()
    const first = (await queue.list({ sessionId: sessionA }))[0]
    await queue.cancel(first?.id ?? '')
    await expect(queue.enqueue(spec())).resolves.toBeDefined()
  })
})

describe('AC-19 get and list', () => {
  it('lists oldest first, filters by session, and get returns undefined for unknown ids', async () => {
    const { queue, clock } = await setupQueue([controlledRunner()])
    const a = await queue.enqueue(spec())
    clock.advance(1000)
    const b = await queue.enqueue(spec({ sessionId: sessionB }))
    clock.advance(1000)
    const c = await queue.enqueue(spec())
    expect((await queue.list()).map((j) => j.id)).toEqual([a.job.id, b.job.id, c.job.id])
    expect((await queue.list({ sessionId: sessionA })).map((j) => j.id)).toEqual([
      a.job.id,
      c.job.id,
    ])
    expect((await queue.get(b.job.id))?.sessionId).toBe(sessionB)
    expect(await queue.get(randomUUID())).toBeUndefined()
  })
})
