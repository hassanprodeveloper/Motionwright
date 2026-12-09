import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { BrandKit } from '@shared/brand'
import { GenerationSettings } from '@shared/generation'
import { createFakeAgent } from '../agent/fake'
import { createBrandWiring } from '../brand/attach'
import { createBrandStore } from '../brand/store'
import { input } from '../brand/test-kit'
import { createGenerationStore } from '../generations/store'
import { createFakeRenderer } from '../render/fake'
import { createRenderQueue } from '../render/queue'
import { createVersionStore } from '../versions/store'
import { createChatService } from './service'
import { settingsFromStartForm, startForm } from './start-form'

const current = GenerationSettings.parse({ kind: 'video', destination: 'youtube-video' })
const kit = (name: string, patch: Partial<BrandKit> = {}): BrandKit => ({
  ...input(name),
  id: crypto.randomUUID(),
  fonts: { heading: { family: 'Inter' }, body: { family: 'Georgia' } },
  logo: null,
  createdAt: 'a',
  updatedAt: 'b',
  ...patch,
})
const field = (kits: BrandKit[], name: string) => {
  const form = startForm(undefined, kits)
  if (form.type !== 'form') throw new Error('not a form')
  const f = form.fields.find((x) => x.name === name)
  return { f, first: form.fields[0] }
}

describe('start form brand kit select', () => {
  it('is absent without kits, and the style and voice selects have no "From brand kit"', () => {
    expect(field([], 'brandKitId').f).toBeUndefined()
    const style = field([], 'style').f
    expect(style?.kind === 'select' && style.options.some((o) => o.value === 'brand')).toBe(false)
  })

  it('is the first field with "No brand kit" then every kit with a colour strip', () => {
    const a = kit('Acme')
    const { f, first } = field([a, kit('Beta')], 'brandKitId')
    expect(first?.name).toBe('brandKitId')
    if (f?.kind !== 'select') throw new Error('not a select')
    expect(f.options[0]).toEqual({ value: '', label: 'No brand kit' })
    expect(f.options[1]).toMatchObject({ value: a.id, label: 'Acme' })
    expect(f.options[1]?.swatch).toEqual(['#112233', '#445566', '#ff5500'])
    expect(f.options).toHaveLength(3)
  })

  it('adds "From brand kit" to the style and voice selects when a kit exists', () => {
    for (const name of ['style', 'voice']) {
      const f = field([kit('Acme')], name).f
      expect(f?.kind === 'select' && f.options.some((o) => o.value === 'brand')).toBe(true)
    }
  })
})

describe('settingsFromStartForm with kits', () => {
  const a = kit('Acme', { style: 'stickman', voice: { id: 'sample:arlo', speed: 1 } })
  const plain = kit('Plain')

  it('stores the chosen kit id, and drops an unknown one', () => {
    expect(settingsFromStartForm(current, { brandKitId: a.id }, undefined, [a]).brandKitId).toBe(
      a.id,
    )
    expect(settingsFromStartForm(current, { brandKitId: 'gone' }, undefined, [a]).brandKitId).toBe(
      null,
    )
    expect(settingsFromStartForm(current, { brandKitId: '' }, undefined, [a]).brandKitId).toBe(null)
  })

  it('resolves "From brand kit" to the kit style and voice', () => {
    const s = settingsFromStartForm(
      current,
      { brandKitId: a.id, style: 'brand', voice: 'brand', captions: true },
      undefined,
      [a],
    )
    expect(s).toMatchObject({ style: 'stickman', voice: 'sample:arlo', captions: true })
  })

  it('falls back to the old default when the kit has none, or when no kit is chosen', () => {
    const none = settingsFromStartForm(
      current,
      { brandKitId: plain.id, style: 'brand', voice: 'brand' },
      undefined,
      [plain],
    )
    expect(none).toMatchObject({ style: null, voice: null })
    const noKit = settingsFromStartForm(current, { style: 'brand', voice: 'brand' }, undefined, [a])
    expect(noKit).toMatchObject({ style: null, voice: null })
  })
})

describe('chat service: submitting the start form with a kit', () => {
  it('writes brandKitId and gives the generation its own copy of the kit', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-sfb-'))
    const generations = createGenerationStore(join(dir, 'generations'))
    const kits = createBrandStore({ root: join(dir, 'kits'), trashRoot: join(dir, 'trash') })
    const made = await kits.create(input('Acme'))
    const id = (await generations.create({ kind: 'video', destination: 'ad', title: 'T' })).id
    const contexts: string[] = []
    const chat = createChatService({
      store: generations,
      agent: {
        runTurn: (t) => (contexts.push(t.context), createFakeAgent([{ say: 'ok' }]).runTurn(t)),
      },
      isReady: async () => true,
      emit: () => undefined,
      versions: createVersionStore(generations.folder),
      queue: createRenderQueue(createFakeRenderer(() => [])),
      brand: createBrandWiring({ store: kits, generations }),
    })
    const opened = await chat.open(id)
    const form = opened.find((b) => b.type === 'form')
    if (form?.type !== 'form') throw new Error('no form')
    expect(form.fields[0]?.name).toBe('brandKitId')
    await chat.send(id, {
      kind: 'form',
      formId: form.id,
      values: { description: 'A teaser', brandKitId: made.id },
    })
    expect((await generations.readSettings(id)).brandKitId).toBe(made.id)
    const folder = generations.folder(id)
    expect(JSON.parse(await readFile(join(folder, 'brand.json'), 'utf8')).name).toBe('Acme')
    expect(contexts[0]).toContain('Brand kit: Acme')
  })
})
