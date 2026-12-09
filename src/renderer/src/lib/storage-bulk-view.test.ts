import { describe, expect, it } from 'vitest'
import { trashAsk } from './storage-bulk-view'

describe('trashAsk', () => {
  it('names the count and size, and says the videos can be restored', async () => {
    const ask = trashAsk(2, 2_500_000, () => Promise.resolve())
    expect(ask.title).toBe('Move 2 videos to the trash')
    expect(ask.summary).toBe('2 videos, 2.4 MB in all')
    expect(ask.note).toMatch(/restored/)
  })
  it('uses the singular for one video', () => {
    expect(trashAsk(1, 10, () => Promise.resolve()).title).toBe('Move 1 video to the trash')
  })
})
