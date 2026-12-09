import { describe, expect, it } from 'vitest'
import { VOICE_SAMPLES } from '@shared/voice-samples'
import { buildVoicesView } from './voices-view'

const list = (packInstalled: boolean) => ({
  packInstalled,
  samples: [...VOICE_SAMPLES],
  uploads: [],
})
const none = { query: '', gender: undefined, useCase: undefined }

describe('buildVoicesView', () => {
  it('shows every card, playable, when the pack is installed', () => {
    const v = buildVoicesView(list(true), none)
    expect(v.cards).toHaveLength(VOICE_SAMPLES.length)
    expect(v.cards.every((c) => c.canPlay)).toBe(true)
    expect(v.packMissing).toBe(false)
    expect(v.empty).toBe(false)
  })

  it('still shows cards but none playable when the pack is not installed', () => {
    const v = buildVoicesView(list(false), none)
    expect(v.cards).toHaveLength(VOICE_SAMPLES.length)
    expect(v.cards.some((c) => c.canPlay)).toBe(false)
    expect(v.packMissing).toBe(true)
  })

  it('filters by query, gender and use case, and flags an empty result', () => {
    const f = buildVoicesView(list(true), { ...none, gender: 'F' })
    expect(f.cards.length).toBeGreaterThan(0)
    expect(f.cards.every((c) => c.sample.gender === 'F')).toBe(true)
    const q = buildVoicesView(list(true), { ...none, query: VOICE_SAMPLES[0]!.name })
    expect(q.cards.map((c) => c.sample.id)).toContain(VOICE_SAMPLES[0]!.id)
    const e = buildVoicesView(list(true), { ...none, query: 'zzzz-nothing' })
    expect(e.cards).toEqual([])
    expect(e.empty).toBe(true)
  })
})
