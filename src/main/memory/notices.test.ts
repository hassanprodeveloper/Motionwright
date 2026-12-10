import { randomUUID } from 'node:crypto'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ChatBlock } from '@shared/chat-blocks'
import { createMemoryNotices } from './notices'
import { createMemoryStore } from './store'

const setup = async () => {
  const dataDir = await mkdtemp(join(tmpdir(), 'memnotice-'))
  const store = createMemoryStore({ dataDir })
  const added: { sessionId: string; block: ChatBlock }[] = []
  const patches: { id: string; patch: Record<string, unknown> }[] = []
  const chat = {
    add: async (sessionId: string, block: ChatBlock) => {
      added.push({ sessionId, block })
      return {} as never
    },
    patch: async (_s: string, id: string, patch: Record<string, unknown>) => {
      patches.push({ id, patch })
      return {} as never
    },
  }
  const notices = createMemoryNotices({ dataDir, chat, store })
  return { store, notices, added, patches }
}
const draft = (title: string, body = 'body') => ({ title, kind: 'preference' as const, body })
const tokenOf = (b: ChatBlock | undefined): string =>
  b?.type === 'notice' && b.action ? b.action.token : ''

describe('memory notices (spec 055 AC-8)', () => {
  it('posts a notice with an Undo for a save, and Undo deletes the new memory', async () => {
    const { store, notices, added, patches } = await setup()
    const sessionId = randomUUID()
    const { memory } = await store.save(draft('Calm pacing'))
    await notices.announce(sessionId, { action: 'saved', memory })
    const block = added[0]?.block
    expect(block).toMatchObject({
      type: 'notice',
      topic: 'memory',
      text: 'Remembered: Calm pacing',
      action: { label: 'Undo', kind: 'undo-memory' },
    })
    expect(await notices.undo(tokenOf(block))).toMatchObject({ ok: true })
    expect(await store.get(memory.id)).toBeUndefined()
    expect(patches[0]?.patch).toMatchObject({ done: true })
  })

  it('Undo of an update restores the previous text', async () => {
    const { store, notices, added } = await setup()
    const first = await store.save(draft('A', 'old'))
    const next = await store.save({ ...draft('A', 'new'), id: first.memory.id })
    await notices.announce(randomUUID(), {
      action: 'updated',
      memory: next.memory,
      previous: first.memory,
    })
    await notices.undo(tokenOf(added[0]?.block))
    expect((await store.get(first.memory.id))?.body).toBe('old')
  })

  it('Undo of a forget brings the memory back', async () => {
    const { store, notices, added } = await setup()
    const { memory } = await store.save(draft('Gone'))
    await store.forget(memory.id)
    await notices.announce(randomUUID(), { action: 'forgot', memory })
    expect(added[0]?.block).toMatchObject({ text: 'Forgot: Gone' })
    await notices.undo(tokenOf(added[0]?.block))
    expect(await store.get(memory.id)).toEqual(memory)
  })

  it('a token works once; a bad token is refused', async () => {
    const { store, notices, added } = await setup()
    const { memory } = await store.save(draft('X'))
    await notices.announce(randomUUID(), { action: 'saved', memory })
    const token = tokenOf(added[0]?.block)
    expect(await notices.undo(token)).toMatchObject({ ok: true })
    expect(await notices.undo(token)).toMatchObject({ ok: false })
    expect(await notices.undo('../../etc/passwd')).toMatchObject({ ok: false })
  })
})
