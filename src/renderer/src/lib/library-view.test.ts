import { describe, expect, it } from 'vitest'
import {
  deleteLibraryPrompt,
  durationLabel,
  emptyLabel,
  libraryTitle,
  nameProblem,
  pickedMessage,
  plainReason,
} from './library-view'

describe('library view', () => {
  it('formats durations as m:ss', () => {
    expect(durationLabel(5)).toBe('0:05')
    expect(durationLabel(65.4)).toBe('1:05')
    expect(durationLabel(3600)).toBe('60:00')
  })

  it('uses the narration recording wording for voices', () => {
    expect(libraryTitle('voices')).toBe('Voices')
    expect(emptyLabel('voices')).toMatch(/narration recording/i)
    expect(emptyLabel('music')).toMatch(/track/i)
  })

  it('checks names for 1 to 60 characters', () => {
    expect(nameProblem('')).toMatch(/name/i)
    expect(nameProblem('x'.repeat(61))).toMatch(/60/)
    expect(nameProblem(' ok ')).toBeUndefined()
  })

  it('warns about dependents before delete', () => {
    expect(deleteLibraryPrompt('Ana', 0).body).toMatch(/trash/)
    const two = deleteLibraryPrompt('Ana', 2)
    expect(two.title).toBe('Delete "Ana"?')
    expect(two.body).toMatch(/2 generations/)
    expect(deleteLibraryPrompt('Ana', 1).body).toMatch(/1 generation\b/)
  })
})

describe('plainReason', () => {
  it('strips the Electron wrapper', () => {
    const wrapped = new Error(
      "Error invoking remote method 'library:import': Error: This file has no audio in it.",
    )
    expect(plainReason(wrapped, 'x')).toBe('This file has no audio in it.')
    expect(plainReason('nope', 'fallback')).toBe('fallback')
  })
})

describe('pickedMessage', () => {
  it('asks the agent to use the new entry', () => {
    expect(pickedMessage('voices', 'Ana')).toBe(
      'I added the narration recording "Ana". Please use it as the voice.',
    )
    expect(pickedMessage('music', 'Loop')).toBe(
      'I added the track "Loop". Please use it as the music.',
    )
  })
})
