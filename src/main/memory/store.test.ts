import { randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { MEMORY_MAX_COUNT } from '@shared/memory'
import { MemoryFullError, MemoryNotFoundError, createMemoryStore } from './store'

let n = 0
const setup = async () => {
  const dataDir = await mkdtemp(join(tmpdir(), 'mem-'))
  let t = Date.UTC(2026, 0, 1)
  const store = createMemoryStore({
    dataDir,
    now: () => new Date((t += 1000)),
    newId: () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`,
  })
  return { dataDir, store }
}
const draft = (title: string, body = 'Body text') => ({ title, kind: 'preference' as const, body })

describe('memory store (spec 055 AC-1, AC-2)', () => {
  it('saves, lists newest first, gets and forgets', async () => {
    const { store } = await setup()
    const a = await store.save(draft('A'))
    const b = await store.save(draft('B'))
    expect(a.previous).toBeUndefined()
    expect((await store.list()).memories.map((m) => m.title)).toEqual(['B', 'A'])
    expect((await store.get(a.memory.id))?.body).toBe('Body text')
    expect((await store.forget(b.memory.id))?.title).toBe('B')
    expect(await store.forget(b.memory.id)).toBeUndefined()
  })

  it('updates by id, keeping createdAt and returning the previous state', async () => {
    const { store } = await setup()
    const { memory } = await store.save(draft('A'))
    const next = await store.save({ ...draft('A2', 'New'), id: memory.id })
    expect(next.previous?.title).toBe('A')
    expect(next.memory.createdAt).toBe(memory.createdAt)
    expect(next.memory.updatedAt > memory.updatedAt).toBe(true)
    await expect(store.save({ ...draft('X'), id: randomUUID() })).rejects.toBeInstanceOf(
      MemoryNotFoundError,
    )
  })

  it('round-trips awkward text and a source', async () => {
    const { store } = await setup()
    const src = { sessionId: randomUUID(), blockId: 'b1' }
    const body = 'line one\n---\nline: two # not a comment'
    const { memory } = await store.save(draft('Title: "quoted"', body), src)
    const got = await store.get(memory.id)
    expect(got).toEqual(memory)
    expect(got?.body).toBe(body)
    expect(got?.source).toEqual(src)
  })

  it('lists a broken file as a problem and keeps going', async () => {
    const { store, dataDir } = await setup()
    await store.save(draft('A'))
    await writeFile(join(dataDir, 'memory', 'broken.md'), 'no front matter')
    const { memories, problems } = await store.list()
    expect(memories).toHaveLength(1)
    expect(problems).toEqual([{ file: 'broken.md', reason: expect.any(String) }])
  })

  it('refuses the 201st memory but still allows edits', async () => {
    const { store, dataDir } = await setup()
    const first = await store.save(draft('0'))
    const base = await readFile(join(dataDir, 'memory', `${first.memory.id}.md`), 'utf8')
    await mkdir(join(dataDir, 'memory'), { recursive: true })
    for (let i = 1; i < MEMORY_MAX_COUNT; i++) {
      const id = `10000000-0000-4000-8000-${String(i).padStart(12, '0')}`
      await writeFile(join(dataDir, 'memory', `${id}.md`), base.replace(first.memory.id, id))
    }
    await expect(store.save(draft('one more'))).rejects.toBeInstanceOf(MemoryFullError)
    await expect(store.save({ ...draft('edit'), id: first.memory.id })).resolves.toBeDefined()
  })

  it('serialises parallel writes and leaves no temp files', async () => {
    const { store, dataDir } = await setup()
    await Promise.all(Array.from({ length: 20 }, (_, i) => store.save(draft(`m${i}`))))
    expect((await store.list()).memories).toHaveLength(20)
    expect((await readdir(join(dataDir, 'memory'))).filter((f) => f.endsWith('.tmp'))).toEqual([])
  })

  it('restore puts a memory back or deletes it; clear removes all', async () => {
    const { store } = await setup()
    const { memory } = await store.save(draft('A'))
    await store.forget(memory.id)
    await store.restore(memory.id, memory)
    expect(await store.get(memory.id)).toEqual(memory)
    await store.restore(memory.id, undefined)
    expect(await store.get(memory.id)).toBeUndefined()
    await store.save(draft('B'))
    expect(await store.clear()).toBe(1)
  })
})

describe('memory store source', () => {
  it('an update keeps the original source', async () => {
    const { store } = await setup()
    const first = { sessionId: randomUUID() }
    const { memory } = await store.save(draft('A'), first)
    const updated = await store.save({ ...draft('A2'), id: memory.id }, { sessionId: randomUUID() })
    expect(updated.memory.source).toEqual(first)
  })
})
