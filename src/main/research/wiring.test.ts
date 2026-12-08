import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ChatEvent } from '@shared/chat'
import { createFakeAgent } from '../agent/fake'
import { makeChat } from '../chat/chat-kit'
import { createChatService } from '../chat/service'
import { createGenerationStore } from '../generations/store'
import { createFakeRenderer } from '../render/fake'
import { createRenderQueue } from '../render/queue'
import { createSettingsStore } from '../settings/store'
import { createVersionStore } from '../versions/store'
import { createFakePageFetcher, createFakeSearcher } from './fake'
import { createResearchWiring } from './wiring'

async function setup() {
  const root = await mkdtemp(join(tmpdir(), 'mw-rw-'))
  const generations = createGenerationStore(join(root, 'generations'))
  const settings = createSettingsStore(root)
  const opened: string[] = []
  const searcher = createFakeSearcher()
  const wiring = createResearchWiring({
    generations,
    settings,
    searcher,
    fetcher: () => createFakePageFetcher(),
    openUrl: async (u) => void opened.push(u),
  })
  const id = (await generations.create({ kind: 'video', destination: 'ad', title: 'T' })).id
  return { generations, settings, wiring, id, opened, searcher }
}

describe('research wiring', () => {
  it('is on only when the app switch and the generation switch are both on', async () => {
    const s = await setup()
    expect(await s.wiring.isEnabled(s.id)).toBe(true)
    await s.settings.update((x) => ({ ...x, research: { enabled: false } }))
    expect(await s.wiring.isEnabled(s.id)).toBe(false)
    await s.settings.update((x) => ({ ...x, research: { enabled: true } }))
    await s.generations.writeSettings(s.id, {
      ...(await s.generations.readSettings(s.id)),
      research: false,
    })
    expect(await s.wiring.isEnabled(s.id)).toBe(false)
  })
  it('opens only sources saved for that generation and only http(s)', async () => {
    const s = await setup()
    const blocks: unknown[] = []
    const tools = s.wiring.tools(s.id, {
      add: async (b) => void blocks.push(b),
      patch: async () => undefined,
      signal: new AbortController().signal,
    })
    await tools.call('search_web', { query: 'kinetic type trends' })
    await s.wiring.openSource(s.id, 'https://wyzowl.com/kinetic-typography/')
    expect(s.opened).toEqual(['https://wyzowl.com/kinetic-typography/'])
    await expect(s.wiring.openSource(s.id, 'https://evil.example/')).rejects.toThrow()
    await expect(s.wiring.openSource(s.id, 'file:///etc/passwd')).rejects.toThrow()
    expect(s.opened).toHaveLength(1)
  })
  it('lists the last queries', async () => {
    const s = await setup()
    const tools = s.wiring.tools(s.id, {
      add: async () => undefined,
      patch: async () => undefined,
      signal: new AbortController().signal,
    })
    await tools.call('search_web', { query: 'kinetic type trends' })
    expect(await s.wiring.recentQueries(s.id)).toEqual(['kinetic type trends'])
  })
})

describe('chat with research', () => {
  async function chatWith(steps: Parameters<typeof createFakeAgent>[0]) {
    const base = await makeChat()
    const settings = createSettingsStore(await mkdtemp(join(tmpdir(), 'mw-rc-')))
    const events: ChatEvent[] = []
    const searcher = createFakeSearcher()
    const wiring = createResearchWiring({
      generations: base.store,
      settings,
      searcher,
      fetcher: () => createFakePageFetcher(),
      openUrl: async () => undefined,
    })
    const chat = createChatService({
      store: base.store,
      agent: createFakeAgent(steps),
      isReady: async () => true,
      emit: (e) => void events.push(e),
      versions: createVersionStore(base.store.folder),
      queue: createRenderQueue(createFakeRenderer(() => [])),
      research: wiring,
    })
    return { ...base, chat, settings, searcher, events }
  }
  it('shows a research block with sources in the chat and saves it', async () => {
    const c = await chatWith([
      { tool: 'search_web', input: { query: 'kinetic type trends' } },
      { say: 'Done' },
    ])
    await c.chat.send(c.id, { kind: 'text', text: 'find trends' })
    const research = (await c.blocks()).filter((b) => b.type === 'research')
    expect(research).toHaveLength(1)
    expect(research[0]).toMatchObject({ state: 'done', notice: true, query: 'kinetic type trends' })
    expect(c.searcher.queries).toEqual(['kinetic type trends'])
  })
  it('refuses with no block once the generation switch is off', async () => {
    const c = await chatWith([
      { tool: 'search_web', input: { query: 'kinetic type trends' } },
      { say: 'Done' },
    ])
    await c.store.writeSettings(c.id, { ...(await c.store.readSettings(c.id)), research: false })
    await c.chat.send(c.id, { kind: 'text', text: 'find trends' })
    expect((await c.blocks()).some((b) => b.type === 'research')).toBe(false)
    expect(c.searcher.queries).toHaveLength(0)
  })
})
