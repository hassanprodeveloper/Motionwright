import { randomUUID } from 'node:crypto'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { memoryContract } from '@shared/ipc/harness/contract-memory'
import type { Session } from '@shared/sessions'
import { createMemoryNotices } from '../../../memory/notices'
import { createMemoryStore } from '../../../memory/store'
import { memoryHandlers } from './memory'

const setup = async () => {
  const dataDir = await mkdtemp(join(tmpdir(), 'memipc-'))
  const store = createMemoryStore({ dataDir })
  const chat = {
    add: async () => ({}) as never,
    patch: async () => ({}) as never,
  }
  const notices = createMemoryNotices({ dataDir, chat, store })
  const patches: unknown[] = []
  const access = {
    updateState: async (_id: string, patch: unknown) => {
      patches.push(patch)
      return {} as Session
    },
  }
  return { store, h: memoryHandlers(store, notices, access), patches }
}

describe('spec 055 memory IPC handlers (AC-10 data)', () => {
  it('list, get, update, delete and clear match the contract', async () => {
    const { store, h } = await setup()
    const { memory } = await store.save({ title: 'A', kind: 'fact', body: 'one' })
    await store.save({ title: 'B', kind: 'fact', body: 'two' })
    const list = memoryContract['memory:list'].output.parse(await h['memory:list']())
    expect(list.memories).toHaveLength(2)
    expect(await h['memory:get']({ id: memory.id })).toEqual(memory)
    expect(await h['memory:get']({ id: randomUUID() })).toBeNull()
    const edited = await h['memory:update']({
      id: memory.id,
      title: 'A2',
      kind: 'correction',
      body: 'changed',
    })
    expect(edited).toMatchObject({ title: 'A2', kind: 'correction', body: 'changed' })
    expect(await h['memory:delete']({ id: memory.id })).toEqual({ deleted: true })
    expect(await h['memory:delete']({ id: memory.id })).toEqual({ deleted: false })
    expect(await h['memory:clear']()).toEqual({ count: 1 })
  })

  it('refuses to update a memory that does not exist', async () => {
    const { h } = await setup()
    await expect(
      h['memory:update']({ id: randomUUID(), title: 'x', kind: 'fact', body: 'y' }),
    ).rejects.toThrow(/no memory/)
  })

  it('undo of an unknown token is refused; setChatOff writes memoryOff', async () => {
    const { h, patches } = await setup()
    expect(await h['memory:undo']({ token: 'nope' })).toMatchObject({ ok: false })
    await h['memory:setChatOff']({ sessionId: randomUUID(), off: true })
    expect(patches).toEqual([{ memoryOff: true }])
  })
})
