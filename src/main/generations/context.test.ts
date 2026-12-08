import { describe, expect, it } from 'vitest'
import { buildContext } from './context'

const base = {
  generation: { title: 'Teaser', kind: 'video', destination: 'youtube-short' },
  settings: {
    kind: 'video',
    destination: 'youtube-short',
    description: 'Launch teaser',
    style: null,
    voice: 'af_heart',
    music: null,
    brandKitId: null,
  },
  brief: '',
  decisions: ['Calm tone'],
  feedback: ['Too fast'],
} as const

describe('buildContext', () => {
  it('lists the locked fields, the set settings, decisions and feedback', () => {
    const text = buildContext(base)
    expect(text).toContain('Kind: video (locked)')
    expect(text).toContain('Destination: youtube-short (locked)')
    expect(text).toContain('Description: Launch teaser')
    expect(text).toContain('Voice: af_heart')
    expect(text).toContain('- Calm tone')
    expect(text).toContain('- Too fast')
  })
  it('omits unset settings', () => {
    expect(buildContext(base)).not.toContain('Style:')
  })
  it('keeps the newest feedback when over the size cap', () => {
    const feedback = Array.from(
      { length: 400 },
      (_, i) => `Correction number ${i} with some detail`,
    )
    const text = buildContext({ ...base, feedback })
    expect(text.length).toBeLessThanOrEqual(6000)
    expect(text).toContain('Correction number 399')
    expect(text).not.toContain('Correction number 0 ')
  })
  it('lists the canvas, and the version once there is one', () => {
    const text = buildContext({
      ...base,
      canvas: { width: 1080, height: 1920 },
      version: { id: 'v1', stage: 'draft' },
    })
    expect(text).toContain('Canvas: 1080x1920')
    expect(text).toContain('Version v1: draft (not approved yet)')
    expect(buildContext(base)).not.toContain('Version')
  })
  it('says when v1 is final', () => {
    expect(buildContext({ ...base, version: { id: 'v1', stage: 'final' } })).toContain(
      'Version v1: final',
    )
  })
})
