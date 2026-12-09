import { describe, expect, it } from 'vitest'
import { VOICE_SAMPLES } from '@shared/voice-samples'
import {
  buildVoicesView,
  describeVoiceSetting,
  voiceChoiceOptions,
  pickerAvailability,
  sampleIdOf,
  ownIdOf,
} from './voices-view'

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

describe('sampleIdOf', () => {
  it('reads the id of a sample setting and nothing else', () => {
    expect(sampleIdOf('sample:arlo')).toBe('arlo')
    expect(sampleIdOf('af_heart')).toBeUndefined()
    expect(sampleIdOf('')).toBeUndefined()
  })
})

describe('describeVoiceSetting', () => {
  it('names a sample and falls back to the raw value', () => {
    expect(describeVoiceSetting('sample:arlo')).toMatch(/^Voice sample: Arlo \(/)
    expect(describeVoiceSetting('zz_unknown')).toBe('zz_unknown')
    expect(describeVoiceSetting('')).toBe('No voice')
  })
})

describe('pickerAvailability', () => {
  it('is open with the pack and otherwise says why it is closed', () => {
    expect(pickerAvailability(list(true))).toEqual({ canChoose: true })
    expect(pickerAvailability(list(false))).toEqual({
      canChoose: false,
      reason: 'Install the voice pack in Setup to choose a sample voice.',
    })
  })
})

describe('voiceChoiceOptions', () => {
  it('keeps No voice only and adds the chosen sample so the selector can show it', () => {
    const plain = voiceChoiceOptions('')
    expect(plain).toEqual([{ value: '', label: 'No voice' }])
    expect(plain.some((o) => o.value.startsWith('sample:'))).toBe(false)
    const withSample = voiceChoiceOptions('sample:arlo')
    expect(withSample.at(-1)?.value).toBe('sample:arlo')
    expect(withSample.at(-1)?.label).toMatch(/^Voice sample: Arlo/)
  })
})

describe('own voices', () => {
  const mine = { id: 'abc', name: 'Ana', seconds: 12, createdAt: 'x' }
  it('reads the id of an own setting and labels it My voice', () => {
    expect(ownIdOf('own:abc')).toBe('abc')
    expect(ownIdOf('sample:arlo')).toBeUndefined()
    expect(describeVoiceSetting('own:abc', [mine])).toBe('My voice: Ana')
    expect(describeVoiceSetting('own:zzz', [mine])).toBe('own:zzz')
  })
  it('offers the chosen own voice next to No voice', () => {
    expect(voiceChoiceOptions('own:abc', [mine])).toEqual([
      { value: '', label: 'No voice' },
      { value: 'own:abc', label: 'My voice: Ana' },
    ])
    expect(voiceChoiceOptions('own:abc')).toHaveLength(1)
  })
  it('lets the user choose when they have a voice, even without the pack', () => {
    expect(pickerAvailability({ ...list(false), uploads: [mine] })).toEqual({ canChoose: true })
    expect(pickerAvailability(list(false)).canChoose).toBe(false)
  })
})
