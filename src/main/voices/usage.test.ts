import { describe, expect, it } from 'vitest'
import type { BrandKit } from '@shared/brand-kit'
import { createVoiceUsage } from './usage'

const kit = (id: string, name: string, voice: unknown) =>
  ({ id, name, voice }) as unknown as BrandKit

describe('voice usage', () => {
  it('names the brand kits that use an own voice', async () => {
    const kits = [
      kit('1', 'Acme', { kind: 'element', ref: { id: 'own-v1', kind: 'voice' } }),
      kit('2', 'Other', { kind: 'element', ref: { id: 'own-v2', kind: 'voice' } }),
      kit('3', 'Old', { kind: 'preset', id: 'af' }),
      kit('4', 'Mute', undefined),
    ]
    const usage = createVoiceUsage({
      list: async () => kits,
      get: async (id) => kits.find((k) => k.id === id),
    })
    expect(await usage('v1')).toEqual(['brand kit "Acme"'])
    expect(await usage('nope')).toEqual([])
  })
})
