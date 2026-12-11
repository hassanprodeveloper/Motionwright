import { describe, expect, it } from 'vitest'
import type { ChatBlock } from '@shared/chat-blocks'
import { createOptionRegistry } from '../../../brand/options'
import { fakeToolContext } from '../../../verify/testing/fake-context'
import { runTool } from '../../../verify/testing/run-tool'
import { createBrandPack } from '.'
import { choosePalette } from './choices'
import { createDraftStore } from './drafts'
import { createBrandKitStore } from './store'

const gate = {
  ensure: async (family: string) =>
    ({ family, state: 'embedded', origin: 'catalogue', elementId: `el-${family}` }) as const,
}
const pack = createBrandPack({
  gate,
  system: { has: async () => true },
  library: { find: async () => undefined },
})

async function setup() {
  const ctx = await fakeToolContext()
  const emitted: ChatBlock[] = []
  ctx.emit = async (b) => {
    emitted.push(b)
    return 'block'
  }
  const kits = createBrandKitStore(ctx.dataDir)
  const drafts = createDraftStore(ctx.dataDir)
  const registry = createOptionRegistry(ctx.sessionDir)
  return { ctx, emitted, kits, drafts, registry }
}

const swatches = (['primary', 'secondary', 'accent', 'background', 'text'] as const).map(
  (role, i) => ({ role, hex: ['#1d4ed8', '#0f766e', '#f59e0b', '#fafafa', '#111827'][i]! }),
)
const palette = {
  id: 'pal-1',
  name: 'Ocean',
  reason: 'Calm.',
  swatches,
  badges: [],
  warnings: [],
}

describe('AC-9 drafts', () => {
  it('a name makes the draft; it lists as a draft naming its chat', async () => {
    const { ctx, drafts } = await setup()
    const out = await runTool(pack, 'brand_draft', { name: 'Sunrise Bakery' }, ctx)
    expect(out.status).toBe('ok')
    const [row] = await drafts.list()
    expect(row).toMatchObject({
      name: 'Sunrise Bakery',
      status: 'draft',
      sessionId: ctx.session.id,
    })
  })

  it('a second step in the same chat updates the same draft, not a new one', async () => {
    const { ctx, drafts } = await setup()
    await runTool(pack, 'brand_draft', { name: 'Sunrise' }, ctx)
    await runTool(pack, 'brand_draft', { name: 'Sunrise Bakery', tone: 'warm' }, ctx)
    const rows = await drafts.list()
    expect(rows).toHaveLength(1)
    expect(rows[0]!.name).toBe('Sunrise Bakery')
  })
})

describe('AC-10 autosave', () => {
  it('saves itself once it has a name, five colours and two fonts, applies it and tells the chat', async () => {
    const { ctx, emitted, kits, drafts, registry } = await setup()
    await registry.addPalettes([palette])
    await registry.addFonts([
      { id: 'f-lora', family: 'Lora', source: 'catalogue' },
      { id: 'f-inter', family: 'Inter', source: 'catalogue' },
    ])
    await runTool(pack, 'brand_draft', { name: 'Sunrise Bakery' }, ctx)
    await choosePalette({ kits, drafts, registry, gate }, ctx.session.id, 'pal-1')
    expect(await kits.list()).toEqual([])
    await runTool(pack, 'brand_use_font', { candidateId: 'f-lora', role: 'heading' }, ctx)
    expect(await kits.list()).toEqual([])
    const last = await runTool(
      pack,
      'brand_use_font',
      { candidateId: 'f-inter', role: 'body' },
      ctx,
    )
    expect(last).toMatchObject({ status: 'ok', summary: expect.stringContaining('saved') })

    const [saved] = await kits.list()
    expect(saved).toMatchObject({ name: 'Sunrise Bakery', status: 'saved' })
    const kit = await kits.get(saved!.id)
    expect(kit?.fonts.heading).toMatchObject({ family: 'Lora', element: { id: 'el-Lora' } })
    expect(kit?.sourceSessionId).toBe(ctx.session.id)
    expect(await drafts.list()).toEqual([])
    expect(ctx.statePatches).toEqual([{ brandKitId: saved!.id }])
    expect(ctx.outputs.all[0]).toMatchObject({ kind: 'brand-kit', title: 'Sunrise Bakery' })
    expect(emitted.some((b) => b.type === 'note' && b.text.includes('was saved'))).toBe(true)
  })

  it('an incomplete draft says what is still missing and is not saved', async () => {
    const { ctx, kits } = await setup()
    const out = await runTool(pack, 'brand_draft', { name: 'Acme' }, ctx)
    if (out.status !== 'ok') throw new Error('expected ok')
    expect(out.summary).toContain('heading font')
    expect(await kits.list()).toEqual([])
  })
})
