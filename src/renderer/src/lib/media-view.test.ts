import { describe, expect, it } from 'vitest'
import type { MediaEntry } from '@shared/media-library'
import {
  batchProblems,
  mediaBulkDeletePrompt,
  mediaDeletePrompt,
  mediaFacts,
  mediaView,
  pickState,
} from './media-view'

const entry: MediaEntry = {
  id: '3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10',
  name: 'Logo',
  file: 'image.png',
  thumb: 'thumb.jpg',
  mime: 'image/png',
  bytes: 340 * 1024,
  width: 1200,
  height: 800,
  sha256: 'a'.repeat(64),
  createdAt: '2026-12-09T00:00:00.000Z',
}

describe('media view', () => {
  it('warns that chats keep a copy', () => {
    expect(mediaDeletePrompt('Logo', 0).body).toBe('It moves to the trash and can be restored.')
    expect(mediaDeletePrompt('Logo', 2).body).toContain('2 messages')
    expect(mediaDeletePrompt('Logo', 2).body).toContain('keep their own copy')
    expect(mediaDeletePrompt('Logo', 1).body).toContain('1 message.')
  })
  it('lists each refusal', () => {
    expect(batchProblems({ added: [], rejected: [{ name: 'a', reason: 'a is a PDF.' }] })).toEqual([
      'a is a PDF.',
    ])
  })
  it('points tiles at the library address, thumbnail first', () => {
    expect(mediaView(entry).src).toBe(`app-media://library/media/${entry.id}/thumb.jpg`)
    expect(mediaView(entry).full).toBe(`app-media://library/media/${entry.id}/image.png`)
    expect(mediaView({ ...entry, thumb: undefined }).src).toContain('image.png')
  })
  it('describes size', () => {
    expect(mediaFacts(entry)).toBe('1200 x 800, 340 KB')
    expect(mediaFacts({ ...entry, bytes: 3 * 1024 * 1024 })).toBe('1200 x 800, 3 MB')
  })
  it('limits a pick to the room left in the message', () => {
    expect(pickState(0, 3)).toEqual({ room: 2, label: 'Choose images' })
    expect(pickState(2, 3).label).toBe('Attach 2 images')
    expect(pickState(1, 5)).toMatchObject({ room: 0, label: 'Attach 1 image' })
  })
})

describe('bulk delete prompt', () => {
  it('names the count and sums the usage', () => {
    const none = mediaBulkDeletePrompt(3, 0)
    expect(none.title).toBe('Delete 3 images?')
    expect(none.body).toBe('They move to the trash and can be restored.')
    expect(mediaBulkDeletePrompt(2, 1).body).toContain('1 message.')
    expect(mediaBulkDeletePrompt(2, 4).body).toContain('4 messages')
  })
})
