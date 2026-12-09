import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { RefreshOutcome } from '@shared/voiceover'
import type { AudioTools } from '../audio/tools'
import { createFakeAgent } from '../agent/fake'
import { createGenerationStore } from '../generations/store'
import type { GenerationStore } from '../generations/store'
import { createFakeRenderer } from '../render/fake'
import { createRenderQueue } from '../render/queue'
import { emptyChoices } from '../library/choices'
import { createVersionStore } from '../versions/store'
import type { VersionStore } from '../versions/store'
import { createChatService } from './service'

let store: GenerationStore
let versions: VersionStore
let id: string
let refreshCalls: number
let audioReply: Awaited<ReturnType<AudioTools['refresh']>>

const settings = { voice: 'af_heart', music: null, captions: true }

async function make(stageOfLatest: 'draft' | 'final') {
  store = createGenerationStore(await mkdtemp(join(tmpdir(), 'mw-refresh-chat-')))
  versions = createVersionStore(store.folder)
  id = (await store.create({ kind: 'video', destination: 'youtube-short', title: 'T' })).id
  await store.writeSettings(id, { ...(await store.readSettings(id)), ...settings })
  await mkdir(versions.compositionDir(id), { recursive: true })
  await writeFile(join(versions.compositionDir(id), 'index.html'), '<p/>')
  const draft = join(store.folder(id), 'a.mp4')
  await writeFile(draft, 'old draft')
  await versions.saveDraft({
    generationId: id,
    rendered: draft,
    settings: await store.readSettings(id),
    brief: '',
  })
  if (stageOfLatest === 'final') {
    const out = join(store.folder(id), 'b.mp4')
    await writeFile(out, 'old final')
    await versions.saveFinal({ generationId: id, rendered: out })
  }
  refreshCalls = 0
  audioReply = { ok: true, seconds: 5, before: 6, note: 'ok' }
  return createChatService({
    store,
    agent: createFakeAgent([]),
    isReady: async () => true,
    emit: () => undefined,
    versions,
    queue: createRenderQueue(createFakeRenderer()),
    audio: {
      choices: async () => emptyChoices,
      tools: () => ({
        call: async () => ({ ok: true, message: '' }),
        cleanup: async () => undefined,
        refresh: async () => (refreshCalls++, audioReply),
      }),
    },
  })
}

const outcomeOf = async (chat: Awaited<ReturnType<typeof make>>): Promise<RefreshOutcome> =>
  chat.refreshVoiceover(id)

describe('refresh voiceover', () => {
  beforeEach(() => undefined)

  it('a final video gets a new draft and a new final; the old version stays', async () => {
    const chat = await make('final')
    const r = await outcomeOf(chat)
    expect(r).toEqual({ state: 'done', versionId: 'v2', final: true })
    const all = await versions.list(id)
    expect(all.map((v) => [v.id, v.stage])).toEqual([
      ['v2', 'final'],
      ['v1', 'final'],
    ])
    expect(all[0]?.request).toMatch(/voiceover refresh/i)
  })

  it('a draft-only video gets a new draft and no final; the old draft stays', async () => {
    const chat = await make('draft')
    const r = await outcomeOf(chat)
    expect(r).toEqual({ state: 'done', versionId: 'v2', final: false })
    const all = await versions.list(id)
    expect(all.map((v) => [v.id, v.stage])).toEqual([
      ['v2', 'draft'],
      ['v1', 'draft'],
    ])
  })

  it('reports a skip with the audio reason and makes no version', async () => {
    const chat = await make('final')
    audioReply = { ok: false, skipped: true, error: 'No voiceover.' }
    expect(await outcomeOf(chat)).toEqual({ state: 'skipped', reason: 'No voiceover.' })
    expect(await versions.list(id)).toHaveLength(1)
  })

  it('reports a failed audio step as failed', async () => {
    const chat = await make('final')
    audioReply = { ok: false, skipped: false, error: 'The voice module is not installed.' }
    expect(await outcomeOf(chat)).toEqual({
      state: 'failed',
      error: 'The voice module is not installed.',
    })
  })

  it('is refused while the generation is busy and does not touch the audio', async () => {
    const chat = await make('final')
    const first = chat.refreshVoiceover(id)
    const second = await chat.refreshVoiceover(id)
    expect(second.state).toBe('failed')
    await first
    expect(refreshCalls).toBe(1)
  })
})
