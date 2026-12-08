import { describe, expect, it } from 'vitest'
import { MAX_PDF_PAGES, MAX_SLIDES } from '@shared/canvas'
import { TOOL_DESCRIPTIONS } from './tool-descriptions'
import { SYSTEM_PROMPT } from './system-prompt'
import { STILL_SECTIONS } from './still-prompt'

const VIDEO_ONLY = [
  /gsap/i,
  /__timelines/,
  /data-composition-id/,
  /make_voiceover/,
  /make_music/,
  /data-duration/,
  /\bseconds\b/i,
  /\bcaptions?\b/i,
]

describe('still prompt sections', () => {
  it('has one section per kind, each in the system prompt', () => {
    expect(Object.keys(STILL_SECTIONS)).toEqual(['common', 'image', 'slider', 'pdf'])
    for (const text of Object.values(STILL_SECTIONS)) expect(SYSTEM_PROMPT).toContain(text)
  })

  it.each(Object.entries(STILL_SECTIONS))('%s: video rules do not leak in', (_name, text) => {
    for (const re of VIDEO_ONLY) expect(text).not.toMatch(re)
  })

  it('common: plain static pages, no draft, no approval, edits make a new version', () => {
    const t = STILL_SECTIONS.common
    expect(t).toMatch(/no script/i)
    expect(t).toMatch(/system fonts/i)
    expect(t).toMatch(/no draft|straight to the result/i)
    expect(t).toMatch(/new version/i)
    expect(t).toMatch(/Canvas/)
  })

  it('image: one index.html at exactly the canvas size, and what to ask', () => {
    expect(STILL_SECTIONS.image).toContain('index.html')
    expect(STILL_SECTIONS.image).toMatch(/exactly the canvas/i)
    expect(STILL_SECTIONS.image).toMatch(/ask/i)
  })

  it('slider: slides/NN.html in order with the limit, and what to ask', () => {
    const t = STILL_SECTIONS.slider
    expect(t).toContain('slides/01.html')
    expect(t).toContain(`${MAX_SLIDES} slides`)
    expect(t).toMatch(/no gaps/i)
    expect(t).toMatch(/ask/i)
  })

  it('pdf: one section.page per page with the limit, and what to ask', () => {
    const t = STILL_SECTIONS.pdf
    expect(t).toContain('<section class="page">')
    expect(t).toContain(`${MAX_PDF_PAGES} pages`)
    expect(t).toMatch(/ask/i)
  })

  it('the video section stays and no longer says other kinds are unavailable', () => {
    expect(SYSTEM_PROMPT).toContain('Building a video')
    expect(SYSTEM_PROMPT).not.toMatch(/other kinds are not available/i)
  })

  it('the render tool text covers stills and keeps the video rules', () => {
    expect(TOOL_DESCRIPTIONS.render).toMatch(/image|slider|PDF/i)
    expect(TOOL_DESCRIPTIONS.render).toMatch(/draft/i)
  })
})
