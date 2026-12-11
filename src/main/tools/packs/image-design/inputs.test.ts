import { describe, expect, it } from 'vitest'
import { ImageExportInput, ImageExportPayload, ImageWriteInput } from './inputs'

const file = { path: 'index.html', content: '<main></main>' }

describe('AC-6 image-design input schemas', () => {
  it('image_write takes a target, files and placed image/logo elements', () => {
    const ok = ImageWriteInput.parse({
      name: 'launch-thumb',
      target: 'youtube-thumbnail',
      files: [file],
      elements: [{ ref: { id: 'el1', kind: 'image' }, as: 'face.png' }],
    })
    expect(ok.elements).toHaveLength(1)
    expect(ImageWriteInput.parse({ name: 'a', target: 'poster', files: [file] }).elements).toEqual(
      [],
    )
  })
  it('refuses voices as elements, bad asset names and more than 10 elements', () => {
    const base = { name: 'a', target: 'poster', files: [file] }
    expect(
      ImageWriteInput.safeParse({ ...base, elements: [{ ref: { id: 'v', kind: 'voice' } }] })
        .success,
    ).toBe(false)
    expect(
      ImageWriteInput.safeParse({
        ...base,
        elements: [{ ref: { id: 'i', kind: 'image' }, as: '../x.png' }],
      }).success,
    ).toBe(false)
    const many = Array.from({ length: 11 }, (_, i) => ({ ref: { id: `i${i}`, kind: 'image' } }))
    expect(ImageWriteInput.safeParse({ ...base, elements: many }).success).toBe(false)
  })
  it('a custom size needs both sides within 200..4096', () => {
    const base = { name: 'a', target: 'poster', files: [file] }
    expect(
      ImageWriteInput.safeParse({ ...base, size: { width: 2000, height: 3000 } }).success,
    ).toBe(true)
    expect(ImageWriteInput.safeParse({ ...base, size: { width: 2000 } }).success).toBe(false)
    expect(ImageWriteInput.safeParse({ ...base, size: { width: 100, height: 100 } }).success).toBe(
      false,
    )
  })
  it('export format is png, jpg or pdf; payload needs the resolved target and format', () => {
    expect(ImageExportInput.safeParse({ name: 'a', title: 'T', format: 'webp' }).success).toBe(
      false,
    )
    expect(ImageExportInput.parse({ name: 'a', title: 'T' }).format).toBeUndefined()
    expect(
      ImageExportPayload.safeParse({
        sessionId: '6f2feee9-84db-43e0-a597-1c2f42e5b0b8',
        name: 'a',
        title: 'T',
        target: 'poster',
      }).success,
    ).toBe(false)
  })
})
