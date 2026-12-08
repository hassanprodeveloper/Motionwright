import { describe, expect, it } from 'vitest'
import type { Version } from '@shared/version'
import { previewOf } from './version-media'

const base: Version = {
  id: 'v1',
  number: 1,
  stage: 'final',
  createdAt: 'x',
  draftFile: 'versions/v1/draft.mp4',
  outputFile: 'versions/v1/output.mp4',
}

describe('previewOf', () => {
  it('plays the final video, or the draft when there is none', () => {
    expect(previewOf(base)).toEqual({ media: 'video', file: 'versions/v1/output.mp4' })
    expect(previewOf({ ...base, outputFile: undefined }).file).toBe('versions/v1/draft.mp4')
  })
  it('shows an image as its PNG', () => {
    const v = {
      ...base,
      media: 'image' as const,
      draftFile: 'versions/v1/output.png',
      outputFile: 'versions/v1/output.png',
    }
    expect(previewOf(v)).toEqual({ media: 'image', file: 'versions/v1/output.png' })
  })
  it('shows a slider as its slides in order', () => {
    const files = ['versions/v1/slide-01.png', 'versions/v1/slide-02.png']
    const v = {
      ...base,
      media: 'slider' as const,
      draftFile: files[0]!,
      outputFile: files[0],
      outputFiles: files,
    }
    expect(previewOf(v)).toEqual({ media: 'slider', file: files[0], files })
  })
  it('shows a PDF as page previews and never as the PDF itself', () => {
    const files = ['versions/v1/page-01.png']
    const v = {
      ...base,
      media: 'pdf' as const,
      draftFile: files[0]!,
      outputFile: 'versions/v1/output.pdf',
      outputFiles: files,
    }
    const p = previewOf(v)
    expect(p).toEqual({ media: 'pdf', file: files[0], files })
    expect(JSON.stringify(p)).not.toContain('.pdf')
  })
})
