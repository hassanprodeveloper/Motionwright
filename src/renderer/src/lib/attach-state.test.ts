import { describe, expect, it } from 'vitest'
import type { AttachmentRef } from '@shared/attachments'
import { emptyAttach, mergeBatch, withoutItem } from './attach-state'

const ref = (n: number): AttachmentRef => ({
  id: `3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f1${String(n)}`,
  name: `${String(n)}.png`,
  mime: 'image/png',
  bytes: 1,
  width: 1,
  height: 1,
  sha256: 'a'.repeat(64),
  file: 'attachments/x.png',
  source: 'paste',
})

describe('attach state', () => {
  it('adds accepted images and keeps each refusal as a message', () => {
    const s = mergeBatch(
      emptyAttach,
      { added: [ref(1)], rejected: [{ name: 'x', reason: 'x is a PDF.' }] },
      ['too big'],
    )
    expect(s.items).toHaveLength(1)
    expect(s.problems).toEqual(['too big', 'x is a PDF.'])
  })
  it('never holds more than five and says which were left out', () => {
    const first = mergeBatch(emptyAttach, { added: [1, 2, 3, 4].map(ref), rejected: [] })
    const s = mergeBatch(first, { added: [ref(5), ref(6)], rejected: [] })
    expect(s.items.map((a) => a.name)).toEqual(['1.png', '2.png', '3.png', '4.png', '5.png'])
    expect(s.problems).toEqual(['6.png was not added: at most 5 images per message.'])
  })
  it('removes one and clears old messages', () => {
    const s = withoutItem({ items: [ref(1), ref(2)], problems: ['old'] }, ref(1).id)
    expect(s).toEqual({ items: [ref(2)], problems: [] })
  })
})
