import { describe, expect, it } from 'vitest'
import { BrandKit, BrandKitDraft, BrandKitPatch } from './brand-kit'

const draft = {
  name: 'Acme',
  palette: [
    { role: 'primary', hex: '#C2410C' },
    { role: 'background', hex: '#0b0b0f' },
    { role: 'text', hex: '#fafafa' },
  ],
  fonts: { heading: { family: 'Poppins' }, body: { family: 'Inter' } },
}
const kitMeta = {
  id: '6f2feee9-84db-43e0-a597-1c2f42e5b0b8',
  version: 1,
  createdAt: '2026-12-11T10:00:00.000Z',
  updatedAt: '2026-12-11T10:00:00.000Z',
}

describe('AC-7 BrandKit schema', () => {
  it('accepts a minimal kit, lower-cases hex and fills defaults', () => {
    const k = BrandKitDraft.parse(draft)
    expect(k.palette[0]!.hex).toBe('#c2410c')
    expect(k.fonts.body.weights).toEqual([400, 700])
    expect(k.rules).toEqual({ do: [], dont: [] })
    expect(k.tone).toBe('')
  })
  it('requires the primary, background and text roles once each', () => {
    expect(BrandKitDraft.safeParse({ ...draft, palette: draft.palette.slice(0, 2) }).success).toBe(
      false,
    )
    const dup = [...draft.palette, { role: 'text', hex: '#000000' }]
    expect(BrandKitDraft.safeParse({ ...draft, palette: dup }).success).toBe(false)
  })
  it('refuses bad hex, unknown keys and wrong element kinds', () => {
    expect(
      BrandKitDraft.safeParse({
        ...draft,
        palette: [{ role: 'primary', hex: 'red' }, ...draft.palette.slice(1)],
      }).success,
    ).toBe(false)
    expect(BrandKitDraft.safeParse({ ...draft, colors: {} }).success).toBe(false)
    expect(BrandKitDraft.safeParse({ ...draft, logo: { id: 'x', kind: 'voice' } }).success).toBe(
      false,
    )
    const fonts = {
      heading: { family: 'Poppins', element: { id: 'f', kind: 'image' } },
      body: { family: 'Inter' },
    }
    expect(BrandKitDraft.safeParse({ ...draft, fonts }).success).toBe(false)
  })
  it('caps rules and tone', () => {
    const many = Array.from({ length: 11 }, (_, i) => `Rule number ${i}`)
    expect(BrandKitDraft.safeParse({ ...draft, rules: { do: many, dont: [] } }).success).toBe(false)
    expect(BrandKitDraft.safeParse({ ...draft, tone: 'x'.repeat(201) }).success).toBe(false)
  })
  it('a saved kit has id, version ≥ 1 and timestamps, and stays strict', () => {
    expect(BrandKit.parse({ ...draft, ...kitMeta }).version).toBe(1)
    expect(BrandKit.safeParse({ ...draft, ...kitMeta, version: 0 }).success).toBe(false)
    expect(BrandKit.safeParse({ ...draft, ...kitMeta, extra: true }).success).toBe(false)
  })
  it('voice is a preset (id, optional speed) or a voice element', () => {
    const ok = (voice: unknown) => BrandKitDraft.safeParse({ ...draft, voice }).success
    expect(ok({ kind: 'preset', id: 'af_heart', speed: 1.1 })).toBe(true)
    expect(ok({ kind: 'element', ref: { id: 'v1', kind: 'voice' } })).toBe(true)
    expect(ok({ kind: 'element', ref: { id: 'i1', kind: 'image' } })).toBe(false)
    expect(ok({ kind: 'preset', id: 'af_heart', speed: 3 })).toBe(false)
    expect(ok('af_heart')).toBe(false)
  })
  it('a patch is partial and can remove logo and voice with null', () => {
    expect(BrandKitPatch.parse({ tone: 'calm' })).toEqual({ tone: 'calm' })
    expect(BrandKitPatch.parse({ logo: null, voice: null })).toEqual({
      logo: null,
      voice: null,
    })
    expect(BrandKitPatch.safeParse({ nope: 1 }).success).toBe(false)
  })
})
