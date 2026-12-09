import { describe, expect, it } from 'vitest'
import { parseTrashName, stampToDate } from './trash-names'

const g = '3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10'

describe('trash names', () => {
  it('reads a trashed generation', () => {
    const parsed = parseTrashName(`${g}-2026-12-01T10-20-30-456Z`)
    expect(parsed).toEqual({
      kind: 'generation',
      deletedAt: new Date('2026-12-01T10:20:30.456Z'),
      id: g,
    })
  })

  it('reads a trashed library entry', () => {
    expect(parseTrashName(`library-voices-${g}-1764584430456`)).toEqual({
      kind: 'library',
      deletedAt: new Date(1764584430456),
      id: g,
      library: 'voices',
    })
    expect(parseTrashName(`library-music-${g}-1764584430456`)).toMatchObject({ library: 'music' })
    expect(parseTrashName(`library-media-${g}-1764584430456`)).toMatchObject({
      kind: 'library',
      library: 'media',
    })
  })

  it('reads a trashed brand kit', () => {
    expect(parseTrashName(`brand-${g}-1764584430456`)).toEqual({
      kind: 'brand-kit',
      deletedAt: new Date(1764584430456),
      id: g,
    })
  })

  it('returns undefined for a name it does not know', () => {
    expect(parseTrashName('random-folder')).toBeUndefined()
    expect(parseTrashName('library-other-x-1')).toBeUndefined()
  })

  it('turns a version trash stamp into a date', () => {
    expect(stampToDate('2026-12-01T10-20-30-456Z')).toEqual(new Date('2026-12-01T10:20:30.456Z'))
    expect(stampToDate('nonsense')).toBeUndefined()
  })
})
