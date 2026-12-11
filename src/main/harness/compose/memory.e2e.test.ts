import { describe, expect, it } from 'vitest'
import type { FakeStep } from '../../engine/fake'
import { buildKit } from './e2e-kit'

const SAVE: FakeStep = {
  tool: 'memory_save',
  input: { title: 'Calm pacing', kind: 'preference', body: 'Prefers calm pacing in every video.' },
}
const DONE: FakeStep = { stream: 'Done.' }

/** Spec 055 T12: memory saved in chat A shows in chat B's bearings; forget removes it; off hides it. */
describe('user memory end to end (fake engine, real MCP server)', () => {
  it('saved in chat A appears in chat B, forget removes it, undo restores it', async () => {
    const kit = await buildKit((_t, i) => (i === 0 ? [SAVE, DONE] : [DONE]))
    const a = await kit.create('Remember that I like calm pacing')
    await kit.harness.runner.idle(a)

    const notice = (await kit.blocks(a)).find((b) => b.type === 'notice')
    expect(notice).toMatchObject({ topic: 'memory', text: 'Remembered: Calm pacing' })
    expect(kit.fake.turns[0]?.bearings).not.toContain('<memory>')

    const b = await kit.create('Make a launch video')
    await kit.harness.runner.idle(b)
    const bearings = kit.fake.turns[1]?.bearings ?? ''
    expect(bearings).toContain('<memory>')
    expect(bearings).toContain('preference · Calm pacing: Prefers calm pacing in every video.')

    const { memories } = await kit.h['memory:list']()
    expect(memories).toHaveLength(1)
    const id = memories[0]?.id ?? ''
    // Forget through the tool path: the next chat has no memory section.
    await kit.h['memory:delete']({ id })
    const c = await kit.create('Another one')
    await kit.harness.runner.idle(c)
    expect(kit.fake.turns[2]?.bearings).not.toContain('<memory>')

    // Undo of the first save deletes nothing now (already gone) but is accepted once.
    const token = notice?.type === 'notice' ? (notice.action?.token ?? '') : ''
    expect(await kit.h['memory:undo']({ token })).toMatchObject({ ok: true })
    expect(await kit.h['memory:undo']({ token })).toMatchObject({ ok: false })
  })

  it('the forget tool removes a memory and posts a notice', async () => {
    let handle = ''
    const kit = await buildKit((_t, i) =>
      i === 0 ? [SAVE, DONE] : [{ tool: 'memory_forget', input: { id: handle } }, DONE],
    )
    const a = await kit.create('Remember calm pacing')
    await kit.harness.runner.idle(a)
    handle = ((await kit.h['memory:list']()).memories[0]?.id ?? '').slice(0, 8)

    await kit.send(a, 'Forget that')
    await kit.harness.runner.idle(a)
    expect((await kit.h['memory:list']()).memories).toEqual([])
    const texts = (await kit.blocks(a)).flatMap((b) => (b.type === 'notice' ? [b.text] : []))
    expect(texts).toContain('Forgot: Calm pacing')
  })

  it('off, read-only and the per-chat switch hide the section and the tools', async () => {
    const kit = await buildKit((_t, i) => (i === 0 ? [SAVE, DONE] : [DONE]))
    const a = await kit.create('Remember calm pacing')
    await kit.harness.runner.idle(a)

    await kit.settings.update({ memory: 'read-only' })
    const ro = await kit.create('Read only chat')
    await kit.harness.runner.idle(ro)
    const roTurn = kit.fake.turns.at(-1)
    expect(roTurn?.bearings).toContain('<memory>')
    expect(roTurn?.mcp.allowedTools).toContain('memory_read')
    expect(roTurn?.mcp.allowedTools).not.toContain('memory_save')

    await kit.settings.update({ memory: 'off' })
    const off = await kit.create('Off chat')
    await kit.harness.runner.idle(off)
    const offTurn = kit.fake.turns.at(-1)
    expect(offTurn?.bearings).not.toContain('<memory>')
    expect(offTurn?.mcp.allowedTools.some((t) => t.startsWith('memory_'))).toBe(false)

    await kit.settings.update({ memory: 'on' })
    const chat = await kit.create('Per chat')
    await kit.harness.runner.idle(chat)
    await kit.h['memory:setChatOff']({ sessionId: chat, off: true })
    await kit.send(chat, 'Next message')
    await kit.harness.runner.idle(chat)
    const offChat = kit.fake.turns.at(-1)
    expect(offChat?.bearings).not.toContain('<memory>')
    expect(offChat?.mcp.allowedTools).not.toContain('memory_save')
    expect((await kit.harness.store.get(chat))?.state.memoryOff).toBe(true)
  })

  it('secrets are refused and nothing is saved', async () => {
    const kit = await buildKit([
      {
        tool: 'memory_save',
        input: { title: 'Login', kind: 'fact', body: 'my password: hunter2hunter' },
      },
      DONE,
    ])
    const a = await kit.create('Remember my password')
    await kit.harness.runner.idle(a)
    expect((await kit.h['memory:list']()).memories).toEqual([])
  })
})
