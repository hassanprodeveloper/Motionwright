import { randomUUID } from 'node:crypto'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { FontCheck } from '@shared/fonts'
import { draftKit } from '../../../verify/testing/fixtures'
import { setKitFont } from './kit-font'
import { createBrandKitStore } from './store'

const gateOf = (check: (family: string) => FontCheck) => ({
  ensure: async (family: string) => check(family),
})

describe('spec 057 AC-8: font of a saved kit', () => {
  it('sets the role font after the gate and bumps the version', async () => {
    const kits = createBrandKitStore(await mkdtemp(join(tmpdir(), 'mw-kit-')))
    const kit = await kits.create(draftKit())
    const gate = gateOf((family) => ({
      family,
      state: 'embedded',
      origin: 'catalogue',
      elementId: randomUUID(),
    }))
    const done = await setKitFont({ kits, gate }, kit.id, 'heading', 'Lora')
    expect(done.ok).toBe(true)
    expect(done.kit?.fonts.heading.family).toBe('Lora')
    expect(done.kit?.fonts.heading.element?.kind).toBe('font')
    expect(done.kit?.fonts.body.family).toBe('Inter')
    expect(done.kit?.version).toBe(kit.version + 1)
    expect((await kits.get(kit.id))?.fonts.heading.family).toBe('Lora')
  })
  it('a refused font leaves the kit as it was', async () => {
    const kits = createBrandKitStore(await mkdtemp(join(tmpdir(), 'mw-kit-')))
    const kit = await kits.create(draftKit())
    const gate = gateOf((family) => ({ family, state: 'unusable', message: 'Not installed.' }))
    const done = await setKitFont({ kits, gate }, kit.id, 'body', 'Nope')
    expect(done.ok).toBe(false)
    expect(done.check?.state).toBe('unusable')
    expect(done.kit).toBeUndefined()
    expect(await kits.get(kit.id)).toEqual(kit)
  })
  it('an unknown kit is refused without asking the gate', async () => {
    const kits = createBrandKitStore(await mkdtemp(join(tmpdir(), 'mw-kit-')))
    const gate = {
      ensure: async (): Promise<FontCheck> => {
        throw new Error('gate must not run')
      },
    }
    const done = await setKitFont({ kits, gate }, randomUUID(), 'body', 'Lora')
    expect(done).toEqual({ ok: false, message: 'That brand kit no longer exists.' })
  })
})
