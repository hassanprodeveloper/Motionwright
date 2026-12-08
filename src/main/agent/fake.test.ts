import { describe, expect, it } from 'vitest'
import { createFakeAgent } from './fake'
import { collect, runAgentContract, turn } from './contract-suite'

runAgentContract('FakeAgent', {
  normal: () => createFakeAgent([{ say: 'Hello' }]),
  hanging: () => createFakeAgent([{ hang: true }]),
})

describe('FakeAgent', () => {
  it('calls tools through the host and reports the session id', async () => {
    const calls: string[] = []
    const t = {
      ...turn(),
      tools: { call: async (n: string) => (calls.push(n), { ok: true as const, message: '' }) },
    }
    const events = await collect(
      createFakeAgent([{ tool: 'show_form', input: {} }, { say: 'Done' }], 's1'),
      t,
    )
    expect(calls).toEqual(['show_form'])
    expect(events).toEqual([
      { type: 'text', text: 'Done' },
      { type: 'done', sessionId: 's1' },
    ])
  })
  it('can fail with a code', async () => {
    const events = await collect(createFakeAgent([{ fail: 'boom', code: 'limit' }]), turn())
    expect(events).toEqual([{ type: 'error', message: 'boom', code: 'limit' }])
  })
})
