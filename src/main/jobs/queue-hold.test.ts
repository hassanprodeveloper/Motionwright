import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { JobPaused } from '../tools/job-paused'
import {
  controlledRunner,
  okResult,
  sessionA,
  sessionB,
  setupQueue,
  spec,
  waitFor,
} from './test-kit'

const statusOf = async (q: Awaited<ReturnType<typeof setupQueue>>['queue'], id: string) =>
  (await q.get(id))?.status

describe('AC-21 pause a chat', () => {
  it('holds queued jobs and releases them in the original order', async () => {
    const runner = controlledRunner()
    const { queue, clock } = await setupQueue([runner])
    const first = await queue.enqueue(spec({ payload: { name: 'one' } }))
    clock.advance(1000)
    const second = await queue.enqueue(spec({ payload: { name: 'two' } }))
    clock.advance(1000)
    const third = await queue.enqueue(spec({ payload: { name: 'three' } }))
    await queue.pauseSession(sessionA)
    expect(await statusOf(queue, second.job.id)).toBe('paused')
    expect(await statusOf(queue, third.job.id)).toBe('paused')
    runner.calls[0]?.finish(okResult())
    await queue.idle()
    expect(runner.calls).toHaveLength(1)
    expect(await statusOf(queue, first.job.id)).toBe('done')
    await queue.resumeSession(sessionA)
    await waitFor(() => runner.calls.length === 2)
    expect(runner.calls[1]?.payload).toMatchObject({ name: 'two' })
    runner.calls[1]?.finish(okResult())
    await waitFor(() => runner.calls.length === 3)
    expect(runner.calls[2]?.payload).toMatchObject({ name: 'three' })
  })

  it('leaves other chats alone', async () => {
    const runner = controlledRunner()
    const { queue } = await setupQueue([runner], { limits: { still: 2 } })
    await queue.pauseSession(sessionA)
    await queue.enqueue(spec({ sessionId: sessionB }))
    await waitFor(() => runner.calls.length === 1)
  })

  it('stops a running resumable job at its boundary, keeping it paused', async () => {
    const runner = { ...controlledRunner(), resumable: true }
    const { queue } = await setupQueue([runner])
    const { job } = await queue.enqueue(spec())
    await waitFor(() => runner.calls.length === 1)
    expect(runner.calls[0]?.ctx.pauseRequested?.()).toBe(false)
    await queue.pauseSession(sessionA)
    expect(runner.calls[0]?.ctx.pauseRequested?.()).toBe(true)
    runner.calls[0]?.fail(new JobPaused())
    await waitFor(async () => (await statusOf(queue, job.id)) === 'paused')
    await queue.resumeSession(sessionA)
    await waitFor(() => runner.calls.length === 2)
    expect(runner.calls[1]?.ctx.job.id).toBe(job.id)
  })

  it('lets a job that cannot resume finish', async () => {
    const runner = controlledRunner()
    const { queue } = await setupQueue([runner])
    const { job } = await queue.enqueue(spec())
    await queue.pauseSession(sessionA)
    expect(runner.calls[0]?.ctx.pauseRequested?.()).toBe(false)
    runner.calls[0]?.finish(okResult())
    await waitFor(async () => (await statusOf(queue, job.id)) === 'done')
  })

  it('holds a job enqueued while the chat is paused', async () => {
    const runner = controlledRunner()
    const { queue } = await setupQueue([runner], {
      recovery: { enabled: () => true, isSessionPaused: async (id) => id === sessionA },
    })
    const { job } = await queue.enqueue(spec())
    expect(job.status).toBe('paused')
    expect(runner.calls).toHaveLength(0)
  })
})

describe('AC-26 pause all', () => {
  it('starts nothing while paused and everything after resume', async () => {
    const runner = controlledRunner()
    const { queue } = await setupQueue([runner])
    await queue.pauseAll()
    expect(queue.pausedAll()).toBe(true)
    await queue.enqueue(spec())
    await queue.idle()
    expect(runner.calls).toHaveLength(0)
    await queue.resumeAll()
    await waitFor(() => runner.calls.length === 1)
    expect(queue.pausedAll()).toBe(false)
  })

  it('asks running resumable jobs to stop at the next part', async () => {
    const runner = { ...controlledRunner(), resumable: true }
    const { queue } = await setupQueue([runner])
    await queue.enqueue(spec())
    await waitFor(() => runner.calls.length === 1)
    await queue.pauseAll()
    expect(runner.calls[0]?.ctx.pauseRequested?.()).toBe(true)
  })
})

describe('AC-25 boot keeps held jobs of paused chats', () => {
  it('keeps a paused job when its chat is paused, queues it otherwise', async () => {
    const runner = controlledRunner()
    const paused = new Set<string>([sessionA])
    const { queue, store } = await setupQueue([runner], {
      recovery: { enabled: () => true, isSessionPaused: async (id) => paused.has(id) },
    })
    const base = {
      lane: 'still',
      kind: 'test.work',
      payload: { name: 'x' },
      label: 'Job',
      status: 'paused',
      waitedOn: true,
      createdAt: '2026-12-11T09:00:00.000Z',
    } as const
    const held = { ...base, id: randomUUID(), sessionId: sessionA }
    const free = { ...base, id: randomUUID(), sessionId: sessionB }
    await store.save(held)
    await store.save(free)
    await queue.recover()
    expect(await statusOf(queue, held.id)).toBe('paused')
    await waitFor(() => runner.calls.length === 1)
    expect(runner.calls[0]?.ctx.job.id).toBe(free.id)
  })
})
