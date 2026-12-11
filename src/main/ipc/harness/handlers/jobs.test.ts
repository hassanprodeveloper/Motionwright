import { describe, expect, it, vi } from 'vitest'
import type { Job } from '@shared/jobs'
import type { JobQueue } from '../../../harness/ports'
import { ID, NOW, ipcFor } from './ipc-kit'
import { jobsHandlers } from './jobs'

const job = (over: Partial<Job> = {}): Job => ({
  id: ID,
  sessionId: '8a1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d4e',
  lane: 'still',
  kind: 'image.export',
  payload: { secret: 'tool input' },
  label: 'Exporting poster',
  status: 'queued',
  waitedOn: true,
  createdAt: NOW,
  ...over,
})

function setup(afterRetry: () => void = () => undefined) {
  const queue = {
    list: vi.fn(async () => [job()]),
    get: vi.fn(async (id: string) => (id === ID ? job() : undefined)),
    cancel: vi.fn(async () => job({ status: 'cancelled' })),
    retry: vi.fn(async () => job({ id: 'b0000000-0000-4000-8000-000000000001', retryOf: ID })),
  } as unknown as JobQueue
  const log = vi.fn()
  const after = vi.fn(afterRetry)
  return { queue, log, after, invoke: ipcFor(jobsHandlers({ queue, afterRetry: after, log })) }
}

describe('jobs IPC handlers', () => {
  it('list narrows by session and never exposes the payload', async () => {
    const { invoke, queue } = setup()
    const sessionId = job().sessionId
    const list = (await invoke('jobs:list', { sessionId })) as object[]
    expect(queue.list).toHaveBeenCalledWith({ sessionId })
    expect(list).toHaveLength(1)
    expect(list[0]).not.toHaveProperty('payload')
  })

  it('get returns the job summary, or null for an unknown id', async () => {
    const { invoke } = setup()
    expect(await invoke('jobs:get', { jobId: ID })).toMatchObject({ id: ID })
    expect(await invoke('jobs:get', { jobId: 'c0000000-0000-4000-8000-000000000002' })).toBeNull()
  })

  it('cancel calls the queue; retry tracks the new job', async () => {
    const { invoke, queue, after } = setup()
    expect(await invoke('jobs:cancel', { jobId: ID })).toMatchObject({ status: 'cancelled' })
    expect(queue.cancel).toHaveBeenCalledWith(ID)
    expect(await invoke('jobs:retry', { jobId: ID })).toMatchObject({ retryOf: ID })
    expect(after).toHaveBeenCalledTimes(1)
  })

  it('retry still answers when tracking throws, and logs it', async () => {
    const { invoke, log } = setup(() => {
      throw new Error('boom')
    })
    expect(await invoke('jobs:retry', { jobId: ID })).toMatchObject({ retryOf: ID })
    expect(log).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['jobs:get', { jobId: 'nope' }],
    ['jobs:cancel', {}],
    ['jobs:retry', { jobId: 5 }],
    ['jobs:list', { sessionId: 'x' }],
  ])('%s rejects bad input %j and never reaches the queue', async (channel, bad) => {
    const { invoke, queue } = setup()
    await expect(invoke(channel, bad)).rejects.toThrow(/Invalid input/)
    expect(queue.list).not.toHaveBeenCalled()
    expect(queue.cancel).not.toHaveBeenCalled()
    expect(queue.retry).not.toHaveBeenCalled()
  })
})
