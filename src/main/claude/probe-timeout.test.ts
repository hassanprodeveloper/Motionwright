import { describe, expect, it } from 'vitest'
import { createRun } from './probe'

describe('createRun timeout override', () => {
  it('uses a per-call timeout instead of the default', async () => {
    const run = createRun(50)
    const slow = await run('/bin/sleep', ['0.4'])
    expect(slow).toMatchObject({ ok: false, reason: 'timeout' })
    expect((await run('/bin/sleep', ['0.4'], 5000)).ok).toBe(true)
  })
})
