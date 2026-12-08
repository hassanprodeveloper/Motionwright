import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import { createFakeAgent } from '../agent/fake'
import type { AgentTurn } from '../agent/port'
import { createBrandWiring } from '../brand/attach'
import { createBrandStore } from '../brand/store'
import type { BrandStore } from '../brand/store'
import { createGenerationStore } from '../generations/store'
import type { GenerationStore } from '../generations/store'
import { createFakeRenderer } from '../render/fake'
import { createRenderQueue } from '../render/queue'
import { createVersionStore } from '../versions/store'
import { createChatService } from './service'
import type { ChatService } from './types'

let generations: GenerationStore
let kits: BrandStore
let chat: ChatService
let id: string
let turns: AgentTurn[]
const basics = (patch: Record<string, string | boolean> = {}) => ({
  primary: '#112233',
  accent: '#ff5500',
  headingFont: 'Inter',
  bodyFont: 'Georgia',
  tone: 'Warm',
  save: false,
  kitName: '',
  ...patch,
})
const blocks = (): Promise<MessageBlock[]> => generations.readChat(id)
const askForm = async () => {
  const form = (await blocks()).find((b) => b.type === 'form' && b.id.startsWith('brand-basics'))
  if (form?.type !== 'form') throw new Error('no brand basics form')
  return form
}

beforeEach(async () => {
  const dir = await mkdtemp(join(tmpdir(), 'mw-sb-'))
  generations = createGenerationStore(join(dir, 'generations'))
  kits = createBrandStore({ root: join(dir, 'kits'), trashRoot: join(dir, 'trash') })
  id = (await generations.create({ kind: 'video', destination: 'ad', title: 'T' })).id
  turns = []
  chat = createChatService({
    store: generations,
    agent: {
      runTurn: (t) => {
        turns.push(t)
        return createFakeAgent(
          turns.length === 1 ? [{ tool: 'ask_brand_basics', input: {} }] : [{ say: 'Thanks' }],
        ).runTurn(t)
      },
    },
    isReady: async () => true,
    emit: () => undefined,
    versions: createVersionStore(generations.folder),
    queue: createRenderQueue(createFakeRenderer(() => [])),
    brand: createBrandWiring({ store: kits, generations }),
  })
  await chat.send(id, { kind: 'text', text: 'make a video' })
})

describe('ask_brand_basics', () => {
  it('shows the app-drawn brand-basics form', async () => {
    const form = await askForm()
    expect(form.fields.map((f) => f.name)).toContain('primary')
    expect(form.isSubmitted).toBe(false)
  })

  it('applies the answers as the generation own copy without saving a kit when the toggle is off', async () => {
    const form = await askForm()
    await chat.send(id, { kind: 'form', formId: form.id, values: basics() })
    const snapshot = JSON.parse(await readFile(join(generations.folder(id), 'brand.json'), 'utf8'))
    expect(snapshot.colors.primary).toBe('#112233')
    expect(await kits.list()).toEqual([])
    expect((await generations.readSettings(id)).brandKitId).toBeNull()
    expect((await askForm()).isSubmitted).toBe(true)
    expect(turns[1]?.context).toContain('Brand kit: My brand')
  })

  it('creates a kit and sets brandKitId when "Save as a brand kit" is on', async () => {
    const form = await askForm()
    await chat.send(id, {
      kind: 'form',
      formId: form.id,
      values: basics({ save: true, kitName: 'Acme' }),
    })
    const [kit] = await kits.list()
    expect(kit?.name).toBe('Acme')
    expect((await generations.readSettings(id)).brandKitId).toBe(kit?.id)
    expect(JSON.parse(await readFile(join(generations.folder(id), 'brand.json'), 'utf8')).id).toBe(
      kit?.id,
    )
  })

  it('returns invalid values as a form error: nothing saved, form stays open, no agent turn', async () => {
    const form = await askForm()
    await chat.send(id, { kind: 'form', formId: form.id, values: basics({ primary: 'blue' }) })
    const after = await askForm()
    expect(after.isSubmitted).toBe(false)
    expect(after.error).toMatch(/main colour/i)
    expect(turns).toHaveLength(1)
    await expect(readFile(join(generations.folder(id), 'brand.json'), 'utf8')).rejects.toThrow()
    await chat.send(id, { kind: 'form', formId: form.id, values: basics() })
    const done = await askForm()
    expect(done.isSubmitted).toBe(true)
    expect(done.error ?? '').toBe('')
  })
})
