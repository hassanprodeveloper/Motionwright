import { describe, expect, it } from 'vitest'
import { FONT_ACCEPT, FONT_RIGHTS_NOTICE, isFontFile, splitFontFiles } from './font-files'

const file = (name: string, type = '') => ({ name, type })

describe('font files in the chat composer', () => {
  it('recognises ttf, otf and woff2 by extension or mime, and nothing else', () => {
    expect(isFontFile(file('Inter.TTF'))).toBe(true)
    expect(isFontFile(file('a.otf'))).toBe(true)
    expect(isFontFile(file('a.woff2', 'font/woff2'))).toBe(true)
    expect(isFontFile(file('a', 'font/ttf'))).toBe(true)
    expect(isFontFile(file('a.woff'))).toBe(false)
    expect(isFontFile(file('a.ttc'))).toBe(false)
    expect(isFontFile(file('logo.png', 'image/png'))).toBe(false)
  })
  it('splits a drop into fonts and the rest (images stay attachments)', () => {
    const files = [file('a.ttf'), file('b.png', 'image/png'), file('c.woff2')]
    const { fonts, others } = splitFontFiles(files)
    expect(fonts.map((f) => f.name)).toEqual(['a.ttf', 'c.woff2'])
    expect(others.map((f) => f.name)).toEqual(['b.png'])
  })
  it('offers only the three types to the file dialog and carries the spec 010 line', () => {
    expect(FONT_ACCEPT).toBe('.ttf,.otf,.woff2')
    expect(FONT_RIGHTS_NOTICE).toBe(
      'Use fonts you have the right to use. Files stay on this computer.',
    )
  })
})
