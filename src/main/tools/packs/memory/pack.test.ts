import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PackManifest, ToolManifest } from '@shared/tools/manifest'
import type { ChatBlock } from '@shared/chat-blocks'
import type { MemoryMode } from '@shared/memory'
import { createMemoryStore } from '../../../memory/store'
import type { ToolContext } from '../../types'
import { createMemoryPack } from './index'
import type { MemoryEvent } from './index'

const setup = async (mode: MemoryMode = 'on') => {
  const store = createMemoryStore({ dataDir: await mkdtemp(join(tmpdir(), 'memtool-')) })
  const events: MemoryEvent[] = []
  const state = { mode }
  const blocks: ChatBlock[] = []
  const pack = createMemoryPack({
    store,
    mode: () => state.mode,
    chatBlocks: async () => blocks,
    announce: async (_ctx, e) => void events.push(e),
  })
  const tool = (name: string) => {
    const t = pack.tools.find((x) => x.manifest.name === name)
    if (!t) throw new Error(name)
    return t
  }
  const ctx = (memoryOff?: boolean): ToolContext =>
    ({
      session: { id: crypto.randomUUID(), state: { memoryOff } },
    }) as unknown as ToolContext
  const call = (name: string, input: unknown, c = ctx()) => {
    const t = tool(name)
    return t.run(t.input.parse(input), c)
  }
  return { store, events, state, blocks, pack, call, ctx }
}

const save = { title: 'Calm pacing', kind: 'preference', body: 'Prefers calm pacing.' }

describe('memory pack (spec 055 AC-5)', () => {
  it('has valid manifests; the three tools are core, local and not async', async () => {
    const { pack } = await setup()
    expect(PackManifest.safeParse(pack.manifest).success).toBe(true)
    expect(pack.tools.map((t) => t.manifest.name).sort()).toEqual([
      'memory_forget',
      'memory_read',
      'memory_save',
    ])
    for (const t of pack.tools) {
      expect(ToolManifest.safeParse(t.manifest).success).toBe(true)
      expect(t.manifest.core && t.manifest.risk === 'local' && !t.manifest.async).toBe(true)
    }
  })

  it('saves, reads by handle, updates without duplicating, forgets', async () => {
    const { call, store, events } = await setup()
    const saved = await call('memory_save', save)
    expect(saved.status).toBe('ok')
    const [m] = (await store.list()).memories
    const handle = m?.id.slice(0, 8) ?? ''
    const read = await call('memory_read', { id: handle })
    expect(read).toMatchObject({ status: 'ok', summary: expect.stringContaining('Prefers calm') })
    await call('memory_save', { ...save, id: handle, body: 'Prefers very calm pacing.' })
    expect((await store.list()).memories).toHaveLength(1)
    expect(events.map((e) => e.action)).toEqual(['saved', 'updated'])
    expect(await call('memory_forget', { id: m?.id })).toMatchObject({ status: 'ok' })
    expect(events.at(-1)?.action).toBe('forgot')
    expect((await store.list()).memories).toHaveLength(0)
  })

  it('AC-7 refuses secrets with a plain reason and saves nothing', async () => {
    const { call, store } = await setup()
    const r = await call('memory_save', { ...save, body: 'my password: hunter2hunter' })
    expect(r).toMatchObject({
      status: 'error',
      error: expect.stringContaining('nothing was saved'),
    })
    expect((await store.list()).memories).toHaveLength(0)
  })

  it('answers an unknown id with a fix', async () => {
    const { call } = await setup()
    expect(await call('memory_forget', { id: 'deadbeef' })).toMatchObject({ status: 'error' })
    expect(await call('memory_save', { ...save, id: 'deadbeef' })).toMatchObject({
      status: 'error',
    })
  })

  it('AC-11 read-only blocks save and forget, off blocks everything', async () => {
    const { call, state, store } = await setup()
    await call('memory_save', save)
    const id = (await store.list()).memories[0]?.id ?? ''
    state.mode = 'read-only'
    expect(await call('memory_save', save)).toMatchObject({ status: 'error' })
    expect(await call('memory_forget', { id })).toMatchObject({ status: 'error' })
    expect(await call('memory_read', { id })).toMatchObject({ status: 'ok' })
    state.mode = 'off'
    expect(await call('memory_read', { id })).toMatchObject({ status: 'error' })
  })

  it('AC-12 a chat with memoryOff behaves as off', async () => {
    const { call, ctx } = await setup()
    expect(await call('memory_save', save, ctx(true))).toMatchObject({ status: 'error' })
  })
})

describe('memory pack: outside content', () => {
  it('refuses save and forget when the turn read outside content', async () => {
    const { call, blocks, store } = await setup()
    blocks.push({ type: 'tool-call', name: 'WebFetch' } as unknown as ChatBlock)
    const saved = await call('memory_save', save)
    expect(saved).toMatchObject({
      status: 'error',
      error: 'This turn read web pages or files, so nothing was saved to memory.',
      fix: 'Ask the user to confirm in their own words; save after they reply.',
    })
    expect((await store.list()).memories).toHaveLength(0)
    const forgot = await call('memory_forget', { id: '12345678' })
    expect(forgot.status).toBe('error')
    expect(forgot).toMatchObject({ error: expect.stringContaining('nothing was saved') })
  })
})
