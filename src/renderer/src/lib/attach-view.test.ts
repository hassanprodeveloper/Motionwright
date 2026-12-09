import { describe, expect, it } from 'vitest'
import type { AttachmentRef } from '@shared/attachments'
import { attachmentViews, fileProblem, screenFiles, typeOfFile } from './attach-view'

const f = (name: string, type: string, size = 100) => ({ name, type, size })

describe('fileProblem', () => {
  it('accepts the four image types and reads the extension when the browser gives no type', () => {
    for (const t of ['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
      expect(fileProblem(f('a', t))).toBeUndefined()
    expect(typeOfFile(f('shot.JPEG', ''))).toBe('image/jpeg')
    expect(fileProblem(f('shot.webp', ''))).toBeUndefined()
  })
  it('names a pdf, a video and an unsupported image plainly', () => {
    expect(fileProblem(f('a.pdf', 'application/pdf'))).toMatch(/PDF/)
    expect(fileProblem(f('a.mov', 'video/quicktime'))).toMatch(/video/)
    expect(fileProblem(f('a.svg', 'image/svg+xml'))).toMatch(/not a supported image/)
  })
  it('refuses a file over the size limit', () => {
    expect(fileProblem(f('big.png', 'image/png', 11 * 1024 * 1024))).toMatch(/10 MB/)
  })
})

describe('screenFiles', () => {
  it('keeps the good ones, reports every other one, and caps the count', () => {
    const r = screenFiles(
      [
        f('1.png', 'image/png'),
        f('x.pdf', 'application/pdf'),
        f('2.png', 'image/png'),
        f('3.png', 'image/png'),
      ],
      3,
    )
    expect(r.accepted.map((x) => x.name)).toEqual(['1.png', '2.png'])
    expect(r.problems).toHaveLength(2)
    expect(r.problems[1]).toMatch(/at most 5/)
  })
})

describe('attachmentViews', () => {
  const ref: AttachmentRef = {
    id: '3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10',
    name: 'logo.png',
    mime: 'image/png',
    bytes: 1,
    width: 1,
    height: 1,
    sha256: 'a'.repeat(64),
    file: 'attachments/a.png',
    thumb: 'attachments/a.thumb.jpg',
    source: 'paste',
  }
  const gen = '11111111-1111-4111-8111-111111111111'
  it('points at app-media, thumbnail first', () => {
    expect(attachmentViews(gen, [ref])[0]).toMatchObject({
      src: `app-media://${gen}/attachments/a.thumb.jpg`,
      full: `app-media://${gen}/attachments/a.png`,
    })
    expect(attachmentViews(gen, [{ ...ref, thumb: undefined }])[0]?.src).toContain('a.png')
  })
})
