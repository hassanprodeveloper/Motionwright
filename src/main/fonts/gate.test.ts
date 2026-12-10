import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFontGate } from './gate'
import { createSessionFonts } from './session-fonts'
import { createSystemFonts } from './system-fonts'

const woff2 = Buffer.concat([Buffer.from('wOF2'), Buffer.alloc(40)])
let root: string
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'mw-gate-'))
})
const make = (fetchBytes = vi.fn().mockResolvedValue(woff2)) => {
  const store = createSessionFonts((id) => join(root, id))
  const gate = createFontGate({
    system: createSystemFonts(async () => ['Arial']),
    store,
    fetchBytes,
    inspect: () => ({ family: 'Lora', hasGlyph: () => true }),
  })
  return { gate, store, fetchBytes }
}

describe('font gate', () => {
  it('accepts an installed family without touching the network', async () => {
    const { gate, fetchBytes } = make()
    expect(await gate.ensure('s', 'Arial', 'Acme')).toMatchObject({ state: 'installed' })
    expect(fetchBytes).not.toHaveBeenCalled()
  })

  it('refuses an unknown family that is not in the catalogue', async () => {
    const { gate } = make()
    const out = await gate.ensure('s', 'Zapfino Deluxe', 'Acme')
    expect(out).toMatchObject({ state: 'unusable' })
    expect(out.message).toContain('is not installed on this computer')
  })

  it('check never downloads: a catalogue family not yet in the kit is unusable', async () => {
    const { gate, fetchBytes } = make()
    expect((await gate.check('s', 'Lora')).state).toBe('unusable')
    expect(fetchBytes).not.toHaveBeenCalled()
  })

  it('ensure downloads a catalogue font into the session once, then it is embedded', async () => {
    const { gate, store, fetchBytes } = make()
    expect(await gate.ensure('s', 'lora', 'Acme')).toEqual({
      family: 'Lora',
      state: 'embedded',
      origin: 'catalogue',
    })
    expect(await store.find('s', 'Lora')).toMatchObject({ ext: 'woff2', origin: 'catalogue' })
    expect((await gate.ensure('s', 'Lora', 'Acme')).state).toBe('embedded')
    expect(fetchBytes).toHaveBeenCalledTimes(1)
  })

  it('offline: the family stays unusable and the check says to retry', async () => {
    const { gate, store } = make(vi.fn().mockRejectedValue(new Error('offline')))
    const out = await gate.ensure('s', 'Lora', 'Acme')
    expect(out).toMatchObject({ state: 'unusable', retry: true })
    expect(out.message).toContain('Retry')
    expect(await store.list('s')).toEqual([])
  })
})
