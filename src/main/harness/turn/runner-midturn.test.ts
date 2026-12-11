import { describe, expect, it } from 'vitest'
import type { ChatBlock } from '@shared/chat-blocks'
import { STEER_NOTE } from './runner'
import { statuses, until } from './test-fakes'
import { createGatedEngine } from './test-engines'
import { createRunnerRig } from './test-setup'

const userTexts = (blocks: ChatBlock[]): string[] =>
  blocks.flatMap((b) => (b.type === 'text' && b.role === 'user' ? [b.text] : []))

async function running() {
  const gated = createGatedEngine()
  const rig = await createRunnerRig(() => gated.engine)
  const s = await rig.newSession()
  await rig.runner.send(s.id, { text: 'first' }, 'queue')
  await until(() => rig.runner.isRunning(s.id))
  return { gated, rig, s }
}

describe('messages during a turn', () => {
  it('AC-26 AC-39 queued messages wait, then run together as the next turn and are recorded on delivery', async () => {
    const { gated, rig, s } = await running()
    await rig.runner.send(s.id, { text: 'second' }, 'queue')
    await rig.runner.send(s.id, { text: 'third' }, 'queue')
    expect(userTexts(rig.chat.blocks(s.id))).toEqual(['first'])
    const queueOps = rig.bus.events.flatMap((e) => (e.type === 'queue' ? [e.change.op] : []))
    expect(queueOps).toEqual(['queued', 'queued'])
    gated.finish()
    await until(() => gated.turns.length === 2)
    expect(gated.turns[1]?.prompt).toContain('second')
    expect(gated.turns[1]?.prompt).toContain('third')
    expect(gated.turns[1]?.engineSessionId).toBe(gated.turns[0]?.newEngineSessionId)
    expect(userTexts(rig.chat.blocks(s.id))).toEqual(['first', 'second', 'third'])
    gated.finish()
    await rig.runner.idle(s.id)
    expect(gated.turns).toHaveLength(2)
  })

  it('AC-27 AC-39 interrupt stops the running turn and runs the message at once with the steer note', async () => {
    const { gated, rig, s } = await running()
    await rig.runner.send(s.id, { text: 'make it red instead' }, 'interrupt')
    await until(() => gated.turns.length === 2)
    expect(gated.turns[0]?.signal.aborted).toBe(true)
    expect(gated.turns[1]?.prompt.startsWith(STEER_NOTE)).toBe(true)
    expect(gated.turns[1]?.engineSessionId).toBe(gated.turns[0]?.newEngineSessionId)
    expect(gated.turns[1]?.prompt).toContain('make it red instead')
    expect(rig.chat.blocks(s.id)).toContainEqual(
      expect.objectContaining({ type: 'turn', state: 'stopped' }),
    )
    gated.finish()
    await rig.runner.idle(s.id)
  })

  it('AC-28 a queued message can be taken back before delivery; afterwards it is a no-op', async () => {
    const { gated, rig, s } = await running()
    await rig.runner.send(s.id, { text: 'never mind' }, 'queue')
    const queued =
      rig.bus.events.flatMap((e) => (e.type === 'queue' ? [e.change.item.id] : []))[0] ?? ''
    await rig.runner.cancelQueued(s.id, queued)
    expect(rig.bus.events.flatMap((e) => (e.type === 'queue' ? [e.change.op] : []))).toEqual([
      'queued',
      'cancelled',
    ])
    gated.finish()
    await rig.runner.idle(s.id)
    expect(gated.turns).toHaveLength(1)
    expect(userTexts(rig.chat.blocks(s.id))).toEqual(['first'])
    await expect(rig.runner.cancelQueued(s.id, queued)).resolves.toBeUndefined()
  })

  it('AC-23 cancel stops the turn, drops queued messages and leaves the session idle', async () => {
    const { gated, rig, s } = await running()
    await rig.runner.send(s.id, { text: 'later' }, 'queue')
    await rig.runner.cancel(s.id)
    await rig.runner.idle(s.id)
    expect(gated.turns).toHaveLength(1)
    expect(gated.turns[0]?.signal.aborted).toBe(true)
    expect(rig.chat.blocks(s.id).at(-1)).toMatchObject({ type: 'turn', state: 'stopped' })
    expect(statuses(rig.bus, s.id).at(-1)).toBe('idle')
    expect(await rig.sessions.get(s.id)).toMatchObject({ status: 'idle', unread: false })
    expect(rig.bus.events.flatMap((e) => (e.type === 'queue' ? [e.change.op] : []))).toContain(
      'cancelled',
    )
  })

  it('AC-23 cancel on an idle session does nothing', async () => {
    const { gated, rig } = await running()
    const other = await rig.newSession()
    const before = rig.bus.events.length
    await rig.runner.cancel(other.id)
    expect(rig.bus.events.length).toBe(before)
    gated.finish()
  })

  it('AC-29 AC-39 a harness resume adds a note, no user block, sends the prompt as is and continues the engine session', async () => {
    const { gated, rig, s } = await running()
    gated.finish()
    await rig.runner.idle(s.id)
    await rig.runner.resume(
      s.id,
      '<background-result>job done</background-result>',
      'Resumed: render finished',
    )
    await until(() => gated.turns.length === 2)
    expect(gated.turns[1]?.prompt).toBe('<background-result>job done</background-result>')
    expect(gated.turns[1]?.engineSessionId).toBe(gated.turns[0]?.newEngineSessionId)
    expect(rig.chat.blocks(s.id)).toContainEqual(
      expect.objectContaining({ type: 'note', text: 'Resumed: render finished' }),
    )
    expect(userTexts(rig.chat.blocks(s.id))).toEqual(['first'])
    gated.finish()
    await rig.runner.idle(s.id)
  })
})
