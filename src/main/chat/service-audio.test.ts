import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createFakeAgent } from '../agent/fake'
import type { AgentTurn } from '../agent/port'
import { createGenerationStore } from '../generations/store'
import type { GenerationStore } from '../generations/store'
import { emptyChoices } from '../library/choices'
import { createFakeRenderer } from '../render/fake'
import { createRenderQueue } from '../render/queue'
import { createVersionStore } from '../versions/store'
import { createChatService } from './service'

let store: GenerationStore
let id: string

beforeEach(async () => {
  store = createGenerationStore(await mkdtemp(join(tmpdir(), 'mw-chat-audio-')))
  id = (await store.create({ kind: 'video', destination: 'youtube-short', title: 'T' })).id
})

const make = (seen: AgentTurn[]) => {
  const inner = createFakeAgent([{ say: 'ok' }], 's1')
  return createChatService({
    store,
    agent: { runTurn: (t) => (seen.push(t), inner.runTurn(t)) },
    isReady: async () => true,
    emit: () => undefined,
    versions: createVersionStore(store.folder),
    queue: createRenderQueue(createFakeRenderer()),
    // No module installed and an empty library: the user must still have choices.
    audio: {
      choices: async () => emptyChoices,
      tools: () => ({
        call: async () => ({ ok: true, message: '' }),
        cleanup: async () => undefined,
        refresh: async () => ({ ok: false as const, skipped: true, error: 'unused' }),
      }),
    },
  })
}

describe('never a dead end', () => {
  it('draws No voiceover and generated music in the start form with nothing installed', async () => {
    const form = (await make([]).open(id))[0]
    if (form?.type !== 'form') throw new Error('no form')
    const voice = form.fields.find((f) => f.name === 'voice')
    const music = form.fields.find((f) => f.name === 'music')
    expect(voice?.kind === 'select' && voice.options.map((o) => o.value)).toEqual([''])
    expect(music?.kind === 'select' && music.options.map((o) => o.value)).toEqual(['', 'generated'])
  })

  it('tells the agent which sound choices exist on every turn', async () => {
    const seen: AgentTurn[] = []
    const chat = make(seen)
    await chat.open(id)
    await chat.send(id, { kind: 'text', text: 'Hello' })
    expect(seen[0]?.context).toContain('Voice choices: null = No voiceover')
    expect(seen[0]?.context).toContain('Music choices: null = None; generated = Generated music')
  })
})
