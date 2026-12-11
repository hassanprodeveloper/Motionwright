import { describe, expect, it, vi } from 'vitest'
import { fakeLibrary } from './fakes'
import { createFontGate } from './gate'
import { createSystemFonts } from './system-fonts'

const woff2 = Buffer.concat([Buffer.from('wOF2'), Buffer.alloc(40)])
const make = (fetchBytes = vi.fn().mockResolvedValue(woff2)) => {
  const store = fakeLibrary()
  const gate = createFontGate({
    system: createSystemFonts(async () => ['Arial']),
    library: store,
    fetchBytes,
    inspect: () => ({ family: 'Lora', hasGlyph: () => true }),
  })
  return { gate, store, fetchBytes }
}

describe('font gate', () => {
  it('accepts an installed family without touching the network', async () => {
    const { gate, fetchBytes } = make()
    expect(await gate.ensure('Arial', 'Acme')).toMatchObject({ state: 'installed' })
    expect(fetchBytes).not.toHaveBeenCalled()
  })

  it('refuses an unknown family that is not in the catalogue', async () => {
    const { gate } = make()
    const out = await gate.ensure('Zapfino Deluxe', 'Acme')
    expect(out).toMatchObject({ state: 'unusable' })
    expect(out.message).toContain('is not installed on this computer')
  })

  it('check never downloads: a catalogue family not yet in the kit is unusable', async () => {
    const { gate, fetchBytes } = make()
    expect((await gate.check('Lora')).state).toBe('unusable')
    expect(fetchBytes).not.toHaveBeenCalled()
  })

  it('ensure downloads a catalogue font into the session once, then it is embedded', async () => {
    const { gate, store, fetchBytes } = make()
    expect(await gate.ensure('lora', 'Acme')).toEqual({
      family: 'Lora',
      state: 'embedded',
      origin: 'catalogue',
      elementId: 'el-1',
    })
    expect(await store.find('Lora')).toMatchObject({ origin: 'catalogue' })
    expect((await gate.ensure('Lora', 'Acme')).state).toBe('embedded')
    expect(fetchBytes).toHaveBeenCalledTimes(1)
  })

  it('offline: the family stays unusable and the check says to retry', async () => {
    const { gate, store } = make(vi.fn().mockRejectedValue(new Error('offline')))
    const out = await gate.ensure('Lora', 'Acme')
    expect(out).toMatchObject({ state: 'unusable', retry: true })
    expect(out.message).toContain('Retry')
    expect(await store.list()).toEqual([])
  })
})
