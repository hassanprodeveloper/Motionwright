import { beforeEach, describe, expect, it } from 'vitest'
import { makeChat } from './chat-kit'

let kit: Awaited<ReturnType<typeof makeChat>>
beforeEach(async () => {
  kit = await makeChat()
  await kit.finishV1()
  await kit.chat.send(kit.id, { kind: 'text', text: 'Make it blue' })
})

describe('chat roll back', () => {
  it('removes newer versions, marks their result blocks and adds a version note', async () => {
    const remaining = await kit.chat.rollback(kit.id, 'v1')
    expect(remaining.map((v) => v.id)).toEqual(['v1'])
    const blocks = await kit.blocks()
    expect(blocks.filter((b) => b.type === 'result' && b.versionId === 'v2')).not.toHaveLength(0)
    for (const b of blocks)
      if (b.type === 'result') expect(b.removed === true).toBe(b.versionId === 'v2')
    expect(blocks.at(-1)).toMatchObject({
      type: 'version-note',
      text: expect.stringContaining('v2'),
    })
    expect(kit.events.at(-1)).toMatchObject({ type: 'block' })
    expect(await kit.store.readDecisions(kit.id)).toContain('Rolled back to v1; removed v2')
  })

  it('the next edit after a roll back is v2 again and the agent gets the restored composition', async () => {
    await kit.chat.rollback(kit.id, 'v1')
    await kit.chat.send(kit.id, { kind: 'text', text: 'Make it green' })
    expect((await kit.versions.current(kit.id))?.id).toBe('v2')
    expect(kit.turns.at(-1)?.sessionId).toBeUndefined()
    expect(kit.turns.at(-1)?.context).toContain('Current composition files:')
    expect(kit.turns.at(-1)?.context).toContain('- v1 (current, final)')
    expect((await kit.versions.current(kit.id))?.request).toBe('Make it green')
  })

  it('is refused while a render runs for the generation', async () => {
    kit.state.hang = true
    const running = kit.chat.send(kit.id, { kind: 'text', text: 'Another' })
    await new Promise((r) => setTimeout(r, 80))
    await expect(kit.chat.rollback(kit.id, 'v1')).rejects.toThrow(/finish|running|busy/i)
    kit.chat.cancel(kit.id)
    await running
  })

  it('refuses the current version', async () => {
    await expect(kit.chat.rollback(kit.id, 'v2')).rejects.toThrow(/current/i)
    expect((await kit.versions.list(kit.id)).map((v) => v.id)).toEqual(['v2', 'v1'])
  })
})
