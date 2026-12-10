import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { CONFIRM_TTL_MS } from './confirm'
import { appKit } from './test-kit'

const sid = randomUUID()
const oid = randomUUID()
const del = { sessionId: sid, outputId: oid }

async function asked() {
  const kit = await appKit()
  await kit.call('app_outputs', 'delete_output', del)
  const card = kit.card()
  if (card?.type !== 'confirm') throw new Error('no card')
  const click = (
    decision: 'approve' | 'cancel',
    over: { token?: string; sessionId?: string } = {},
  ) =>
    kit.confirm({
      sessionId: over.sessionId ?? kit.ctx.session.id,
      blockId: card.id,
      token: over.token ?? card.token,
      decision,
    })
  return { kit, card, click }
}

describe('confirm tokens and app:confirm (spec 056 AC-3)', () => {
  it('the action runs only after the click, with the exact input of the card, and the user is logged', async () => {
    const { kit, click } = await asked()
    expect(kit.calls.filter((c) => c.channel === 'outputs:delete')).toEqual([])
    const result = await click('approve')
    expect(result.state).toBe('done')
    expect(kit.calls.filter((c) => c.channel === 'outputs:delete')).toEqual([
      { channel: 'outputs:delete', input: del },
    ])
    expect(kit.card()).toMatchObject({ state: 'done' })
    expect(kit.logs.at(-1)).toMatchObject({ actor: 'user', action: 'delete_output', ok: true })
  })

  it('a token works once', async () => {
    const { kit, click } = await asked()
    await click('approve')
    expect((await click('approve')).state).toBe('expired')
    expect(kit.calls.filter((c) => c.channel === 'outputs:delete')).toHaveLength(1)
  })

  it('Cancel runs nothing and burns the token', async () => {
    const { kit, click } = await asked()
    expect((await click('cancel')).state).toBe('cancelled')
    expect((await click('approve')).state).toBe('expired')
    expect(kit.calls.filter((c) => c.channel === 'outputs:delete')).toEqual([])
    expect(kit.card()).toMatchObject({ state: 'expired' })
  })

  it('a wrong token, or a token from another chat, does nothing', async () => {
    const { kit, click } = await asked()
    expect((await click('approve', { token: 'guess' })).state).toBe('expired')
    expect((await click('approve', { sessionId: randomUUID() })).state).toBe('expired')
    expect(kit.calls.filter((c) => c.channel === 'outputs:delete')).toEqual([])
  })

  it('expires after 10 minutes', async () => {
    const { kit, click } = await asked()
    kit.advance(CONFIRM_TTL_MS + 1)
    expect((await click('approve')).state).toBe('expired')
    expect(kit.calls.filter((c) => c.channel === 'outputs:delete')).toEqual([])
  })

  it('a handler error shows as failed and is logged', async () => {
    const kit = await appKit([], { 'modules:install': new Error('Disk is full') })
    await kit.call('app_modules', 'install_module', { id: 'voices' })
    const card = kit.card()
    if (card?.type !== 'confirm') throw new Error('no card')
    const input = { sessionId: kit.ctx.session.id, blockId: card.id, token: card.token }
    const result = await kit.confirm({ ...input, decision: 'approve' })
    expect(result).toEqual({ state: 'failed', result: 'Disk is full' })
    expect(kit.logs.at(-1)).toMatchObject({ actor: 'user', ok: false, error: 'Disk is full' })
  })
})
