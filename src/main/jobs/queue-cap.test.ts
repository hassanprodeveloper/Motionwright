import { describe, expect, it } from 'vitest'
import { MAX_PENDING_JOBS_PER_SESSION } from '@shared/jobs'
import type { JobQueueError } from './errors'
import { controlledRunner, sessionA, sessionB, setupQueue, spec } from './test-kit'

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
