import { describe, expect, it } from 'vitest'
import { VOICE_SAMPLES } from '@shared/voice-samples'
import {
  buildVoicesView,
  describeVoiceSetting,
  presetAndSampleOptions,
  pickerAvailability,
  sampleIdOf,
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
  it('names a sample, a preset and falls back to the raw value', () => {
    expect(describeVoiceSetting('sample:arlo')).toMatch(/^Voice sample: Arlo \(/)
    expect(describeVoiceSetting('af_heart')).toBe('Preset voice: Heart')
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

describe('presetAndSampleOptions', () => {
  it('keeps No voice and the presets and adds the chosen sample so the selector can show it', () => {
    const plain = presetAndSampleOptions('af_heart')
    expect(plain[0]).toEqual({ value: '', label: 'No voice' })
    expect(plain.some((o) => o.value === 'af_heart')).toBe(true)
    expect(plain.some((o) => o.value.startsWith('sample:'))).toBe(false)
    const withSample = presetAndSampleOptions('sample:arlo')
    expect(withSample.at(-1)?.value).toBe('sample:arlo')
    expect(withSample.at(-1)?.label).toMatch(/^Voice sample: Arlo/)
  })
})
