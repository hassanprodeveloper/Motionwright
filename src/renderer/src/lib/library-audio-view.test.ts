import { describe, expect, it } from 'vitest'
import type { LibraryEntry } from '@shared/library'
import { audioRows, searchAudio, sortAudio } from './library-audio-view'

const entry = (name: string, createdAt: string): LibraryEntry => ({
  id: crypto.randomUUID(),
  name,
  file: 'a.wav',
  seconds: 5,
  createdAt,
  source: 'upload',
})
const rows = audioRows([
  entry('My narration', '2026-02-01T00:00:00Z'),
  entry('Interview', '2026-03-01T00:00:00Z'),
])

describe('library audio view', () => {
  it('has one row per entry of the user and no preset rows', () => {
    expect(rows.map((r) => r.name)).toEqual(['My narration', 'Interview'])
    expect(rows[0]?.seconds).toBe(5)
  })
  it('searches by name; blank keeps all', () => {
    expect(searchAudio(rows, ' ')).toHaveLength(2)
    expect(searchAudio(rows, 'INTERVIEW')).toHaveLength(1)
  })
  it('sorts a copy', () => {
    const before = [...rows]
    expect(sortAudio(rows, 'newest').map((r) => r.name)).toEqual(['Interview', 'My narration'])
    expect(sortAudio(rows, 'oldest')[0]?.name).toBe('My narration')
    expect(sortAudio(rows, 'az')[0]?.name).toBe('Interview')
    expect(sortAudio(rows, 'za')[0]?.name).toBe('My narration')
    expect(rows).toEqual(before)
  })
})
