import { describe, expect, it } from 'vitest'
import { BrandKit, BrandKitInput, colorList } from './brand'
import { EditableSettings } from './generation'
import { ipcContract } from './ipc/contract'

const input = {
  name: 'Acme',
  colors: {
    primary: '#112233',
    secondary: '#445566',
    accent: '#ff5500',
    background: '#ffffff',
    text: '#000000',
  },
  fonts: { heading: { family: 'Inter' }, body: { family: 'Georgia' } },
  style: null,
  voice: null,
  tone: 'Friendly',
}
const kit = {
  ...input,
  id: crypto.randomUUID(),
  fonts: { heading: { family: 'Inter', asset: 'heading.woff2' }, body: { family: 'Georgia' } },
  logo: { file: 'logo.png', width: 200, height: 80 },
  createdAt: 'now',
  updatedAt: 'now',
}

describe('brand schemas', () => {
  it('accepts a valid input and kit', () => {
    expect(BrandKitInput.parse(input).name).toBe('Acme')
    expect(BrandKit.parse(kit).logo?.width).toBe(200)
    expect(BrandKit.parse({ ...kit, logo: null }).logo).toBeNull()
  })
  it('rejects bad colours, empty or long names, long tone and bad voice speed', () => {
    const ok = (patch: object) => BrandKitInput.safeParse({ ...input, ...patch }).success
    expect(ok({ colors: { ...input.colors, accent: 'red' } })).toBe(false)
    expect(ok({ colors: { ...input.colors, accent: '#fff' } })).toBe(false)
    expect(ok({ name: '   ' })).toBe(false)
    expect(ok({ name: 'x'.repeat(61) })).toBe(false)
    expect(ok({ tone: 'x'.repeat(201) })).toBe(false)
    expect(ok({ voice: { id: 'sample:arlo', speed: 2.5 } })).toBe(false)
    expect(ok({ voice: { id: 'sample:arlo', speed: 1.2 } })).toBe(true)
  })
  it('lists the five colours in order', () => {
    expect(colorList(input.colors)).toEqual(['#112233', '#445566', '#ff5500', '#ffffff', '#000000'])
  })
  it('lets the agent set a kit id or null through the editable settings', () => {
    expect(EditableSettings.partial().parse({ brandKitId: null })).toEqual({ brandKitId: null })
    expect(EditableSettings.partial().parse({ brandKitId: 'abc' })).toEqual({ brandKitId: 'abc' })
  })
  it('declares the ten brand channels', () => {
    for (const c of [
      'list',
      'get',
      'create',
      'update',
      'duplicate',
      'importAsset',
      'clearAsset',
      'usage',
      'delete',
      'assetUrl',
    ])
      expect(Object.keys(ipcContract)).toContain(`brand:${c}`)
    expect(
      ipcContract['brand:importAsset'].input.safeParse({ id: kit.id, role: 'font' }).success,
    ).toBe(false)
  })
})
