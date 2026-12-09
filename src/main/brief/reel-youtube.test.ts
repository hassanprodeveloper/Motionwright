import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { BrandKit } from '@shared/brand'
import type { DestinationId } from '@shared/generation'
import { createFakeAgent } from '../agent/fake'
import type { AgentTurn } from '../agent/port'
import { input } from '../brand/test-kit'
import { createChatService } from '../chat/service'
import type { ChatService } from '../chat/types'
import { createGenerationStore } from '../generations/store'
import type { GenerationStore } from '../generations/store'
import { emptyChoices } from '../library/choices'
import { createFakeRenderer } from '../render/fake'
import { createRenderQueue } from '../render/queue'
import { createVersionStore } from '../versions/store'
import { appendDesignNote } from './notes'
import { createBriefService } from './service'
import type { BriefService } from './service'

const kit: BrandKit = {
  ...input('Ember'),
  colors: {
    primary: '#c2410c',
    secondary: '#1c1917',
    accent: '#f59e0b',
    background: '#faf7f2',
    text: '#1c1917',
  },
  fonts: { heading: { family: 'Poppins' }, body: { family: 'Lora' } },
  voice: { id: 'sample:arlo', speed: 1 },
  id: crypto.randomUUID(),
  logo: null,
  createdAt: 'a',
  updatedAt: 'b',
}

let generations: GenerationStore
let briefs: BriefService
let chat: ChatService
let turns: AgentTurn[]

beforeEach(async () => {
  generations = createGenerationStore(await mkdtemp(join(tmpdir(), 'mw-rt-')))
  briefs = createBriefService({
    store: generations,
    choices: async () => emptyChoices,
    appVersion: '1',
    saveText: async () => false,
  })
  turns = []
  chat = createChatService({
    store: generations,
    agent: {
      runTurn: (t) => {
        turns.push(t)
        return createFakeAgent([{ say: 'ok' }]).runTurn(t)
      },
    },
    isReady: async () => true,
    emit: () => undefined,
    versions: createVersionStore(generations.folder),
    queue: createRenderQueue(createFakeRenderer(() => [])),
  })
})

/** A finished generation: brand kit copy, style, voice, captions, music and the agent's design notes. */
async function source(destination: DestinationId): Promise<string> {
  const g = await generations.create({ kind: 'video', destination, title: 'Launch' })
  await writeFile(join(generations.folder(g.id), 'brand.json'), JSON.stringify(kit))
  await generations.writeSettings(g.id, {
    ...(await generations.readSettings(g.id)),
    style: 'clean-motion',
    voice: 'sample:arlo',
    captions: true,
    music: 'generated',
    brandKitId: kit.id,
  })
  for (const n of ['pace: fast', 'layout: huge centred words', 'Warm and punchy'])
    await appendDesignNote(generations.folder(g.id), n)
  return briefs.build(g.id)
}

async function startFrom(destination: DestinationId, brief: string) {
  const g = await generations.create({ kind: 'video', destination, title: 'Copy' })
  await briefs.apply(g.id, brief)
  await chat.open(g.id)
  await chat.send(g.id, { kind: 'text', text: 'go' })
  return { g, context: turns[0]?.context ?? '' }
}

describe('Reel to YouTube', () => {
  it('keeps the look, takes the size and layout rules of the new destination', async () => {
    const brief = await source('instagram-reel')
    expect(brief).toMatch(/1080x1920.*portrait/)
    const { g, context } = await startFrom('youtube-video', brief)
    expect((await generations.get(g.id))?.destination).toBe('youtube-video')
    expect(context).toContain('Canvas: 1920x1080')
    expect(context).toContain('#c2410c')
    expect(context).toContain('Poppins')
    expect(context).toContain('Lora')
    expect(context).toMatch(/Pace: fast/)
    expect(context).toMatch(/Made for Instagram Reel: 1080x1920/)
    expect(context).toContain('Style: clean-motion')
    expect(context).toContain('Voice: sample:arlo')
    expect(context).toMatch(/Destination preset: YouTube/)
  })
})

describe('YouTube to Reel', () => {
  it('goes the other way: portrait size, same palette and fonts, landscape source noted', async () => {
    const brief = await source('youtube-video')
    expect(brief).toMatch(/1920x1080.*landscape/)
    const { g, context } = await startFrom('instagram-reel', brief)
    expect((await generations.get(g.id))?.destination).toBe('instagram-reel')
    expect(context).toContain('Canvas: 1080x1920')
    expect(context).toContain('#c2410c')
    expect(context).toContain('Poppins')
    expect(context).toMatch(/Made for YouTube.*1920x1080.*landscape/)
  })
})
