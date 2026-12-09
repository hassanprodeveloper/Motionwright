import { describe, expect, it } from 'vitest'
import { stripView } from './slide-strip'

const files = ['versions/v1/slide-01.png', 'versions/v1/slide-02.png', 'versions/v1/slide-03.png']

describe('stripView', () => {
  it('starts on the first file with a counter and no previous', () => {
    expect(stripView(files, 0, 'slider')).toEqual({
      file: files[0],
      label: 'Slide 1 of 3',
      canPrev: false,
      canNext: true,
      index: 0,
    })
  })
  it('knows the last file has no next', () => {
    expect(stripView(files, 2, 'slider')).toMatchObject({
      label: 'Slide 3 of 3',
      canNext: false,
      canPrev: true,
    })
  })
  it('calls the pages of a PDF pages', () => {
    expect(stripView(files, 1, 'pdf').label).toBe('Page 2 of 3')
  })
  it('keeps the index inside the files', () => {
    expect(stripView(files, 9, 'slider').index).toBe(2)
    expect(stripView(files, -4, 'slider').index).toBe(0)
  })
  it('does not offer buttons for a single file', () => {
    expect(stripView(files.slice(0, 1), 0, 'pdf')).toMatchObject({ canPrev: false, canNext: false })
  })
})
