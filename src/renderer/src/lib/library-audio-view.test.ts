import { describe, expect, it } from 'vitest'
import type { LibraryEntry, VoicePreset } from '@shared/library'
import { audioKinds, audioRows, filterAudio, searchAudio, sortAudio } from './library-audio-view'

const preset = (label: string, language: string): VoicePreset => ({
  id: `p_${label}`,
  label,
  language,
  license: 'Apache-2.0 (Kokoro-82M)',
  commercialUse: true,
})
const entry = (name: string, createdAt: string): LibraryEntry => ({
  id: crypto.randomUUID(),
  name,
  file: 'a.wav',
  seconds: 5,
  createdAt,
  source: 'upload',
})
const rows = audioRows(
  [preset('Heart', 'English (US)'), preset('Emma', 'English (UK)')],
  [entry('My narration', '2026-02-01T00:00:00Z'), entry('Interview', '2026-03-01T00:00:00Z')],
)

describe('library audio view', () => {
  it('merges presets and own entries into rows', () => {
    expect(rows.map((r) => [r.name, r.kind])).toEqual([
      ['Heart', 'preset'],
      ['Emma', 'preset'],
      ['My narration', 'mine'],
      ['Interview', 'mine'],
    ])
    expect(rows[0]?.language).toBe('English (US)')
    expect(rows[2]?.seconds).toBe(5)
  })
  it('searches name, language and licence; blank keeps all', () => {
    expect(searchAudio(rows, ' ')).toHaveLength(4)
    expect(searchAudio(rows, 'uk').map((r) => r.name)).toEqual(['Emma'])
    expect(searchAudio(rows, 'kokoro')).toHaveLength(2)
    expect(searchAudio(rows, 'INTERVIEW')).toHaveLength(1)
  })
  it('sorts a copy: own entries first when newest, presets first when oldest', () => {
    const before = [...rows]
    expect(sortAudio(rows, 'newest').map((r) => r.name)).toEqual([
      'Interview',
      'My narration',
      'Heart',
      'Emma',
    ])
    expect(sortAudio(rows, 'oldest').map((r) => r.name)).toEqual([
      'Heart',
      'Emma',
      'My narration',
      'Interview',
    ])
    expect(sortAudio(rows, 'az').map((r) => r.name)).toEqual([
      'Emma',
      'Heart',
      'Interview',
      'My narration',
    ])
    expect(sortAudio(rows, 'za')[0]?.name).toBe('My narration')
    expect(rows).toEqual(before)
  })
  it('filters by kind and lists a kind only when both exist', () => {
    expect(filterAudio(rows, 'preset')).toHaveLength(2)
    expect(filterAudio(rows, 'mine')).toHaveLength(2)
    expect(filterAudio(rows, 'all')).toHaveLength(4)
    expect(audioKinds(rows)).toEqual(['preset', 'mine'])
    expect(audioKinds(rows.slice(2))).toEqual([])
  })
})
