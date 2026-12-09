import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { AgentTurn } from '../agent/port'
import { createFakeAgent } from '../agent/fake'
import type { BrandWiring } from '../brand/port'
import { input } from '../brand/test-kit'
import { writeNotice } from '../collections/notice'
import { createGenerationStore } from '../generations/store'
import { buildContext } from '../generations/context'
import { createFakeRenderer } from '../render/fake'
import { createRenderQueue } from '../render/queue'
import { createVersionStore } from '../versions/store'
import { createChatService } from './service'
import { startForm } from './start-form'

const kit = { ...input('Acme'), id: 'kit-1', logo: null, createdAt: 'a', updatedAt: 'b' }
const wiring: BrandWiring = {
  kits: async () => [kit as never],
  attach: async () => undefined,
  attachDraft: async () => undefined,
  createKit: async () => kit as never,
}

describe('start form preselected kit', () => {
  it('marks the kit chosen by the collection as the default', () => {
    const form = startForm(undefined, [kit as never], 'video', undefined, 'kit-1')
    const f = form.type === 'form' ? form.fields.find((x) => x.name === 'brandKitId') : undefined
    expect(f?.kind === 'select' && f.defaultValue).toBe('kit-1')
  })
  it('has no default when none is given', () => {
    const form = startForm(undefined, [kit as never])
    const f = form.type === 'form' ? form.fields.find((x) => x.name === 'brandKitId') : undefined
    expect(f?.kind === 'select' && f.defaultValue).toBeFalsy()
  })
})

describe('chat of an item started in a collection', () => {
  it('shows the preselected kit, then one notice, once', async () => {
    const store = createGenerationStore(await mkdtemp(join(tmpdir(), 'mw-cc-')))
    const g = await store.create({
      kind: 'video',
      destination: 'youtube-video',
      title: 'T',
      collectionId: '3f2b8c1e-4d5a-4e6f-8a7b-9c0d1e2f3a4b',
    })
    await store.writeSettings(g.id, { ...(await store.readSettings(g.id)), brandKitId: 'kit-1' })
    await writeNotice(store.folder(g.id), ['Your design brief could not be applied.'])
    const turns: AgentTurn[] = []
    const chat = createChatService({
      store,
      agent: createFakeAgent([]),
      isReady: async () => true,
      emit: () => undefined,
      versions: createVersionStore(store.folder),
      queue: createRenderQueue(createFakeRenderer()),
      brand: wiring,
    })
    const blocks = await chat.open(g.id)
    const form = blocks[0]
    const field =
      form?.type === 'form' ? form.fields.find((f) => f.name === 'brandKitId') : undefined
    expect(field?.kind === 'select' && field.defaultValue).toBe('kit-1')
    const notices = blocks.filter((b) => b.type === 'text' && /design brief/.test(b.text))
    expect(notices).toHaveLength(1)
    expect((await chat.open(g.id)).filter((b) => b.type === 'text')).toHaveLength(1)
    expect(turns).toEqual([])
  })
})

describe('context line', () => {
  const base = {
    generation: { title: 'T', kind: 'video', destination: 'youtube-video' },
    settings: {
      kind: 'video',
      destination: 'youtube-video',
      description: '',
      style: null,
      voice: null,
      music: null,
      captions: false,
      brandKitId: null,
      research: true,
    },
    brief: '',
    decisions: [],
    feedback: [],
  } as const
  it('names the collection in one line and is silent without one', () => {
    expect(buildContext({ ...base, collectionName: 'Shorts series' })).toContain(
      'Collection: Shorts series',
    )
    expect(buildContext(base)).not.toContain('Collection:')
  })
})
