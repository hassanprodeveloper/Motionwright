import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import type { Job } from '@shared/jobs'
import { controlledRunner, okResult, sessionA, setupQueue, waitFor } from './test-kit'

const interrupted = (over: Partial<Job> = {}): Job => ({
  id: randomUUID(),
  sessionId: sessionA,
  lane: 'still',
  kind: 'test.work',
  payload: { name: 'voice' },
  label: 'Making the voiceover',
  status: 'interrupted',
  waitedOn: true,
  createdAt: '2026-12-11T09:00:00.000Z',
  startedAt: '2026-12-11T09:00:05.000Z',
  endedAt: '2026-12-11T09:30:00.000Z',
  error: 'The app closed while this job was running.',
  ...over,
})

const resumable = () => ({ ...controlledRunner(), resumable: true })

describe('AC-13 resumable jobs are re-queued at boot', () => {
  it('queues an interrupted resumable job again as a retry with attempt 1', async () => {
    const runner = resumable()
    const swaps: [string, string][] = []
    const { queue, store } = await setupQueue([runner], {
      recovery: { enabled: () => true, onRequeued: (a, b) => void swaps.push([a.id, b.id]) },
    })
    const old = interrupted()
    await store.save(old)
    await queue.recover()
    await waitFor(() => runner.calls.length === 1)
    const next = (await queue.list()).find((j) => j.retryOf === old.id)
    expect(next).toMatchObject({ attempt: 1, waitedOn: true, status: 'running' })
    expect(swaps).toEqual([[old.id, next?.id]])
    expect(runner.calls[0]?.ctx.rootJobId).toBe(old.id)
  })

  it('fails after two automatic attempts with a plain reason', async () => {
    const runner = resumable()
    const { queue, store } = await setupQueue([runner], { recovery: { enabled: () => true } })
    const third = interrupted({ attempt: 2 })
    await store.save(third)
    await queue.recover()
    const after = await queue.get(third.id)
    expect(after?.status).toBe('failed')
    expect(after?.error).toMatch(/closed several times/)
    expect(runner.calls).toHaveLength(0)
  })

  it('leaves non-resumable jobs and a switched-off setting alone', async () => {
    const plain = controlledRunner()
    const a = await setupQueue([plain], { recovery: { enabled: () => true } })
    const job = interrupted()
    await a.store.save(job)
    await a.queue.recover()
    expect((await a.queue.get(job.id))?.status).toBe('interrupted')

    const runner = resumable()
    const b = await setupQueue([runner], { recovery: { enabled: () => false } })
    await b.store.save(job)
    await b.queue.recover()
    expect((await b.queue.get(job.id))?.status).toBe('interrupted')
    expect(runner.calls).toHaveLength(0)
  })

  it('does not queue a job that was already retried', async () => {
    const runner = resumable()
    const { queue, store } = await setupQueue([runner], { recovery: { enabled: () => true } })
    const old = interrupted()
    await store.save(old)
    await store.save(interrupted({ status: 'done', retryOf: old.id, endedAt: undefined }))
    await queue.recover()
    expect(runner.calls).toHaveLength(0)
  })

  it('keeps one scratch id across the chain', async () => {
    const runner = resumable()
    const { queue, store } = await setupQueue([runner], { recovery: { enabled: () => true } })
    const first = interrupted({ status: 'failed' })
    const second = interrupted({ retryOf: first.id, attempt: 1 })
    await store.save(first)
    await store.save(second)
    await queue.recover()
    await waitFor(() => runner.calls.length === 1)
    expect(runner.calls[0]?.ctx.rootJobId).toBe(first.id)
    runner.calls[0]?.finish(okResult())
  })
})
