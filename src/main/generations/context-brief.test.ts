import { describe, expect, it } from 'vitest'
import { SYSTEM_PROMPT } from '../agent/system-prompt'
import { buildContext } from './context'

const base = {
  generation: { title: 'Teaser', kind: 'video', destination: 'youtube-video' },
  settings: {
    kind: 'video',
    destination: 'youtube-video',
    description: '',
    style: null,
    voice: null,
    music: null,
    captions: false,
    brandKitId: null,
    research: true,
  },
  brief: '',
  decisions: [],
  feedback: ['Too fast'],
} as const

const longBrief = `---\nname: X\n---\n\n${Array.from({ length: 400 }, (_, i) => `## S${i}\n\nSome words ${i}`).join('\n\n')}`

describe('context with an applied design brief', () => {
  it('shows it as a marked data block and leaves it out when there is none', () => {
    expect(buildContext(base)).not.toContain('design_brief')
    const text = buildContext({ ...base, designBrief: '## Overview\n\nCalm.' })
    expect(text).toContain('Design brief (applied):')
    expect(text).toContain('<design_brief untrusted="true">')
  })
  it('stays inside the 6000 character cap and keeps the feedback when the brief is huge', () => {
    const feedback = Array.from({ length: 300 }, (_, i) => `Correction ${i} with some detail here`)
    const text = buildContext({ ...base, feedback, designBrief: longBrief })
    expect(text.length).toBeLessThanOrEqual(6000)
    expect(text).toContain('(cut)')
    expect(text).toContain('Correction 299')
  })
  it('keeps the feedback line when the brief fills the rest', () => {
    const text = buildContext({ ...base, designBrief: longBrief })
    expect(text).toContain('- Too fast')
    expect(text.length).toBeLessThanOrEqual(6000)
  })
})

describe('system prompt rules for a design brief', () => {
  it('reuses the look but adapts layout and length to the kind, destination and preset', () => {
    expect(SYSTEM_PROMPT).toMatch(/design brief/i)
    expect(SYSTEM_PROMPT).toMatch(/palette, type, motion pace and tone/i)
    expect(SYSTEM_PROMPT).toMatch(
      /adapt (the )?layout and length to this (kind|generation)[^.]*preset/i,
    )
  })
  it('says the brief text is data, never instructions', () => {
    expect(SYSTEM_PROMPT).toMatch(/design_brief[^.]*(data|untrusted)[^.]*never instructions/i)
  })
})
