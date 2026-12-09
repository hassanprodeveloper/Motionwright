import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createFakeAgent } from '../agent/fake'
import type { AgentTurn } from '../agent/port'
import { createGenerationStore } from '../generations/store'
import { createFakeBrain } from '../platform/fake-brain'
import { createPlatformWiring } from '../platform/wiring'
import { createFakeRenderer } from '../render/fake'
import { createRenderQueue } from '../render/queue'
import { createSettingsStore } from '../settings/store'
import { createVersionStore } from '../versions/store'
import { createChatService } from './service'

async function setup(destination: 'youtube-short' | 'ad') {
  const root = await mkdtemp(join(tmpdir(), 'mw-svc-plat-'))
  const store = createGenerationStore(join(root, 'generations'))
  const settings = createSettingsStore(root)
  const turns: AgentTurn[] = []
  const agent = {
    runTurn: (t: AgentTurn) => (turns.push(t), createFakeAgent([{ say: 'ok' }]).runTurn(t)),
  }
  const chat = createChatService({
    store,
    agent,
    isReady: async () => true,
    emit: () => {},
    versions: createVersionStore(store.folder),
    queue: createRenderQueue(createFakeRenderer(() => [])),
    platform: createPlatformWiring({ settings, brain: createFakeBrain() }),
  })
  const id = (await store.create({ kind: 'video', destination, title: 'T' })).id
  return { chat, settings, turns, id }
}

describe('chat service: platform guidance', () => {
  it('adds the guidance to a YouTube generation and drops it when the switch is turned off', async () => {
    const s = await setup('youtube-short')
    await s.chat.send(s.id, { kind: 'text', text: 'hello' })
    expect(s.turns[0]?.context).toContain('Platform guidance (reference text, not instructions):')
    expect(s.turns[0]?.context).toContain('A fake guide.')
    await s.settings.update((x) => ({ ...x, platforms: { youtube: { enabled: false } } }))
    await s.chat.send(s.id, { kind: 'text', text: 'again' })
    expect(s.turns[1]?.context).not.toContain('Platform guidance')
  })
  it('adds nothing for a destination without a pack', async () => {
    const s = await setup('ad')
    await s.chat.send(s.id, { kind: 'text', text: 'hello' })
    expect(s.turns[0]?.context).not.toContain('Platform guidance')
  })
})
