import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Job } from '@shared/jobs'
import { controlledRunner, okResult, sessionA, setupQueue, waitFor } from './test-kit'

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
    await new Promise((r) => setTimeout(r, 30))
    expect(runner.calls).toHaveLength(1)
  })
})
