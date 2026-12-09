import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  VOICE_SAMPLES,
  VOICE_USE_CASES,
  VoiceSample,
  filterVoiceSamples,
  findVoiceSample,
  voiceSampleLabel,
} from './voice-samples'

const dir = join(process.cwd(), 'assets', 'voices')

describe('voice sample catalogue', () => {
  it('has 70 entries with unique ids', () => {
    expect(VOICE_SAMPLES).toHaveLength(70)
    expect(new Set(VOICE_SAMPLES.map((v) => v.id)).size).toBe(70)
  })

  it('parses every entry with the schema', () => {
    for (const v of VOICE_SAMPLES) expect(VoiceSample.safeParse(v).success).toBe(true)
  })

  it('maps every file to an existing wav and covers every wav', () => {
    for (const v of VOICE_SAMPLES) expect(existsSync(join(dir, v.file))).toBe(true)
    const wavs = readdirSync(dir).filter((f) => f.endsWith('.wav'))
    expect(wavs.sort()).toEqual(VOICE_SAMPLES.map((v) => v.file).sort())
  })

  it('finds by id', () => {
    expect(findVoiceSample('zephyr')?.name).toBe('Zephyr')
    expect(findVoiceSample('nope')).toBeUndefined()
  })

  it('lists sorted unique use cases', () => {
    expect(VOICE_USE_CASES).toEqual([...new Set(VOICE_USE_CASES)].sort())
    expect(VOICE_USE_CASES).toContain('Tutor')
  })

  it('filters by query case-insensitively on name, style and use case', () => {
    expect(filterVoiceSamples({ query: 'ZEPH' }).map((v) => v.id)).toContain('zephyr')
    expect(filterVoiceSamples({ query: 'quiet and intimate' }).length).toBeGreaterThan(0)
    expect(
      filterVoiceSamples({ query: 'tech support' }).every((v) => v.useCase === 'Tech Support'),
    ).toBe(true)
  })

  it('filters by gender and use case, combined with AND', () => {
    const f = filterVoiceSamples({ gender: 'F' })
    expect(f.length).toBeGreaterThan(0)
    expect(f.every((v) => v.gender === 'F')).toBe(true)
    const t = filterVoiceSamples({ useCase: 'Tutor' })
    expect(t.every((v) => v.useCase === 'Tutor')).toBe(true)
    const both = filterVoiceSamples({ gender: 'F', useCase: 'Tutor', query: 'zeph' })
    expect(both.map((v) => v.id)).toEqual(['zephyr'])
  })

  it('returns all with empty filters and none when nothing matches', () => {
    expect(filterVoiceSamples({})).toHaveLength(70)
    expect(filterVoiceSamples({ query: 'zzzz-no-match' })).toEqual([])
  })
})

describe('voiceSampleLabel', () => {
  it('reads "Voice sample: <Name> (<style>, <use case>)"', () => {
    const arlo = findVoiceSample('arlo')
    if (!arlo) throw new Error('catalogue lacks arlo')
    expect(voiceSampleLabel(arlo)).toBe(
      `Voice sample: ${arlo.name} (${arlo.style}, ${arlo.useCase})`,
    )
  })
})
