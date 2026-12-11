import { describe, expect, it } from 'vitest'
import type { ChatBlock } from '@shared/chat-blocks'
import { createOptionRegistry } from '../../../brand/options'
import { fakeToolContext } from '../../../verify/testing/fake-context'
import { runTool } from '../../../verify/testing/run-tool'
import { createBrandPack } from '.'
import { createDraftStore } from './drafts'
import { choosePalette } from './choices'
import { createBrandKitStore } from './store'
import { MIN_CONTRAST } from '@shared/brand-palette'
import { contrastRatio } from '../../../brand/contrast'

const gate = {
  ensure: async (family: string) =>
    family === 'Lora'
      ? ({ family, state: 'embedded', origin: 'catalogue', elementId: 'el-lora' } as const)
      : family === 'Inter'
        ? ({ family, state: 'installed' } as const)
        : ({ family, state: 'unusable', message: `${family} is not installed.` } as const),
}
const pack = createBrandPack({
  gate,
  system: { has: async (f) => f === 'Inter' },
  library: { find: async () => undefined },
})

async function setup() {
  const ctx = await fakeToolContext()
  const emitted: ChatBlock[] = []
  ctx.emit = async (b) => {
    emitted.push(b)
    return 'block'
  }
  return {
    ctx,
    emitted,
    drafts: createDraftStore(ctx.dataDir),
    kits: createBrandKitStore(ctx.dataDir),
  }
}

const paletteOf = (emitted: ChatBlock[]) => {
  const b = emitted.find((x) => x.type === 'palette-options')
  if (b?.type !== 'palette-options') throw new Error('no palette card')
  return b.palettes
}

describe('AC-2 brand_suggest_palette', () => {
  it('shows 1 to 3 palettes that all pass contrast, made by code, and keeps them by id', async () => {
    const { ctx, emitted } = await setup()
    const out = await runTool(
      pack,
      'brand_suggest_palette',
      { mode: 'industry', industry: 'bakery' },
      ctx,
    )
    expect(out.status).toBe('ok')
    const palettes = paletteOf(emitted)
    expect(palettes.length).toBeGreaterThan(0)
    expect(palettes.length).toBeLessThanOrEqual(3)
    for (const p of palettes) {
      const hex = (role: string) => p.swatches.find((s) => s.role === role)!.hex
      expect(contrastRatio(hex('text'), hex('background'))).toBeGreaterThanOrEqual(MIN_CONTRAST)
      expect(await createOptionRegistry(ctx.sessionDir).palette(p.id)).toMatchObject({ id: p.id })
    }
  })

  it('keeps a seed the user gave exactly as the primary colour', async () => {
    const { ctx, emitted } = await setup()
    await runTool(pack, 'brand_suggest_palette', { mode: 'seed', seed: ['#1d4ed8'], count: 1 }, ctx)
    expect(paletteOf(emitted)[0]!.swatches.find((s) => s.role === 'primary')!.hex).toBe('#1d4ed8')
  })

  it('an unavailable request is an error with a fix, not a card', async () => {
    const { ctx, emitted } = await setup()
    const out = await runTool(pack, 'brand_suggest_palette', { mode: 'mood' }, ctx)
    expect(out.status).toBe('error')
    expect(emitted).toEqual([])
  })
})

describe('AC-3 brand_tint_scale', () => {
  it('gives one palette option with the shades listed and saves nothing', async () => {
    const { ctx, emitted, drafts, kits } = await setup()
    const out = await runTool(pack, 'brand_tint_scale', { color: '#1d4ed8' }, ctx)
    expect(out.status).toBe('ok')
    const [p] = paletteOf(emitted)
    expect(p!.reason).toContain('500')
    expect(await drafts.list()).toEqual([])
    expect(await kits.list()).toEqual([])
  })
})

describe('AC-4 applying a palette by id', () => {
  it('looks the palette up server side and puts its five colours into the chat draft', async () => {
    const { ctx, emitted, drafts, kits } = await setup()
    await runTool(pack, 'brand_suggest_palette', { mode: 'industry', industry: 'bakery' }, ctx)
    const [p] = paletteOf(emitted)
    const deps = {
      kits,
      drafts,
      registry: createOptionRegistry(ctx.sessionDir),
      gate,
    }
    const done = await choosePalette(deps, ctx.session.id, p!.id)
    expect(done.ok).toBe(true)
    const draft = await drafts.forSession(ctx.session.id)
    expect(draft?.palette.map((c) => c.hex).sort()).toEqual(p!.swatches.map((s) => s.hex).sort())
    expect((await choosePalette(deps, ctx.session.id, 'not-an-id')).ok).toBe(false)
  })
})

describe('AC-7 brand_use_font and font cards', () => {
  it('brand_suggest_fonts shows catalogue and installed fonts and refuses unknown ones', async () => {
    const { ctx, emitted } = await setup()
    const out = await runTool(
      pack,
      'brand_suggest_fonts',
      { families: ['Lora', 'Inter', 'Nope Sans'] },
      ctx,
    )
    expect(out.status).toBe('ok')
    const card = emitted.find((b) => b.type === 'font-options')
    if (card?.type !== 'font-options') throw new Error('no font card')
    expect(card.fonts.map((f) => [f.family, f.source])).toEqual([
      ['Lora', 'catalogue'],
      ['Inter', 'catalogue'],
    ])
  })

  it('brand_use_font writes the family and the element of a downloaded font; a refused font changes nothing', async () => {
    const { ctx, emitted, drafts } = await setup()
    await runTool(pack, 'brand_suggest_fonts', { category: 'serif', count: 4 }, ctx)
    const card = emitted.find((b) => b.type === 'font-options')
    if (card?.type !== 'font-options') throw new Error('no font card')
    const lora = card.fonts.find((f) => f.family === 'Lora')
    expect(lora).toBeDefined()
    const ok = await runTool(
      pack,
      'brand_use_font',
      { candidateId: lora!.id, role: 'heading' },
      ctx,
    )
    expect(ok.status).toBe('ok')
    expect((await drafts.forSession(ctx.session.id))?.fonts.heading).toMatchObject({
      family: 'Lora',
      element: { id: 'el-lora', kind: 'font' },
    })
    const other = card.fonts.find((f) => f.family !== 'Lora')!
    const refused = await runTool(
      pack,
      'brand_use_font',
      { candidateId: other.id, role: 'body' },
      ctx,
    )
    expect(refused).toMatchObject({ status: 'error', error: expect.stringContaining('refused') })
    expect((await drafts.forSession(ctx.session.id))?.fonts.body).toBeUndefined()
  })

  it('an unknown candidate id is an error', async () => {
    const { ctx } = await setup()
    const out = await runTool(pack, 'brand_use_font', { candidateId: 'nope', role: 'body' }, ctx)
    expect(out.status).toBe('error')
  })

  it('the pack ships its tools by name', () => {
    const names = pack.tools.map((t) => t.manifest.name)
    for (const n of [
      'brand_suggest_palette',
      'brand_tint_scale',
      'brand_suggest_fonts',
      'brand_use_font',
      'brand_draft',
    ])
      expect(names).toContain(n)
  })
})
