import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Job } from '@shared/jobs'
import { controlledRunner, okResult, setupQueue, spec, waitFor } from './test-kit'

describe('AC-16 onChange pushes every saved change', () => {
  it('sends queued → running → done for one job, in order, after each is saved', async () => {
    const runner = controlledRunner()
    const { queue, dataDir, changes } = await setupQueue([runner])
    const seenOnDisk: string[] = []
    // Read synchronously inside the listener: the file must already hold this change.
    queue.onChange((j) => {
      const raw = readFileSync(join(dataDir, 'jobs', `${j.id}.json`), 'utf8')
      seenOnDisk.push((JSON.parse(raw) as { status: string }).status)
    })
    const { job } = await queue.enqueue(spec())
    await waitFor(() => runner.calls.length === 1)
    runner.calls[0]?.finish(okResult())
    await waitFor(() => changes.some((c) => c.status === 'done'))
    const mine = changes.filter((c) => c.id === job.id).map((c) => c.status)
    expect(mine).toEqual(['queued', 'running', 'done'])
    expect(seenOnDisk).toEqual(['queued', 'running', 'done'])
  })

  it('stops calling a listener after unsubscribe', async () => {
    const { queue } = await setupQueue([controlledRunner()])
    const got: Job[] = []
    const off = queue.onChange((j) => got.push(j))
    await queue.enqueue(spec())
    const n = got.length
    off()
    await queue.enqueue(spec())
    expect(got.length).toBe(n)
  })

  it('a throwing listener breaks neither the queue nor other listeners', async () => {
    const runner = controlledRunner()
    const { queue, changes } = await setupQueue([runner])
    queue.onChange(() => {
      throw new Error('bad listener')
    })
    const later: Job[] = []
    queue.onChange((j) => later.push(j))
    const { job } = await queue.enqueue(spec())
    await waitFor(() => runner.calls.length === 1)
    expect(changes.some((c) => c.id === job.id && c.status === 'running')).toBe(true)
    expect(later.some((c) => c.id === job.id && c.status === 'running')).toBe(true)
  })

  it('pushes a cancel as a change', async () => {
    const { queue, changes } = await setupQueue([controlledRunner()])
    await queue.enqueue(spec())
    const { job } = await queue.enqueue(spec())
    await queue.cancel(job.id)
    expect(changes.at(-1)).toMatchObject({ id: job.id, status: 'cancelled' })
  })
})
