import { describe, expect, it } from 'vitest'
import { previewHead, printHead } from './pdf-prepare'

const canvas = { width: 1080, height: 1350 }

describe('printHead', () => {
  it('sets the page size to the canvas with no margin and a break after each page', () => {
    const h = printHead(canvas)
    expect(h).toContain('@page{size:1080px 1350px;margin:0}')
    expect(h).toContain('break-after:page')
    expect(h).toContain('width:1080px')
  })
})

describe('previewHead', () => {
  it('moves the document up by whole pages', () => {
    expect(previewHead(canvas, 0)).toContain('top:-0px')
    expect(previewHead(canvas, 2)).toContain('top:-2700px')
  })
})
