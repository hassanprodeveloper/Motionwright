import { describe, expect, it } from 'vitest'
import { execWithInput } from './sidecar'

describe('speech sidecar process (spec 054)', () => {
  it('AC-6: aborting the job signal kills the running process within 2 s', async () => {
    const abort = new AbortController()
    const started = Date.now()
    const run = execWithInput()('sleep', ['30'], '', { signal: abort.signal })
    setTimeout(() => abort.abort(), 50)
    const done = await run
    expect(done).toMatchObject({ ok: false, error: 'cancelled' })
    expect(Date.now() - started).toBeLessThan(2000)
  })

  it('AC-6: a signal that is already aborted never lets the process run on', async () => {
    const done = await execWithInput()('sleep', ['30'], '', { signal: AbortSignal.abort() })
    expect(done.ok).toBe(false)
  })

  it('AC-2: a call has its own time limit and reports it as timed out', async () => {
    const done = await execWithInput()('sleep', ['30'], '', { timeoutMs: 100 })
    expect(done).toMatchObject({ ok: false, timedOut: true })
  })
})
