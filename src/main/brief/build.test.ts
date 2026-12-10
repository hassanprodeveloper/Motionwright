import { describe, expect, it } from 'vitest'
import { lint } from '@google/design.md/linter'
import type { BrandKit } from '@shared/brand'
import { GenerationSettings } from '@shared/generation'
import { presetOf } from '@shared/presets'
import { input } from '../brand/test-kit'
import { buildBrief, briefMarkdown } from './build'
import type { BriefState } from './build'
import { parseBrief } from './parse'

const kit: BrandKit = {
  ...input('Acme'),
  id: crypto.randomUUID(),
  fonts: { heading: { family: 'Inter' }, body: { family: 'Georgia' } },
  voice: { id: 'sample:arlo', speed: 1.1 },
  logo: null,
  createdAt: 'a',
  updatedAt: 'b',
}

const reel = (over: Partial<BriefState> = {}): BriefState => ({
  generation: { title: 'Spring Reel', kind: 'video', destination: 'instagram-reel' },
  settings: GenerationSettings.parse({
    kind: 'video',
    destination: 'instagram-reel',
    style: 'clean-motion',
    voice: 'sample:arlo',
    captions: true,
    music: 'generated',
    brandKitId: kit.id,
  }),
  kit,
  preset: presetOf('instagram-reel'),
  notes: [
    'pace: fast',
    'layout: one big word per scene',
    'tone: playful',
    'Accent only on key words',
  ],
  appVersion: '0.1.0',
  now: '2026-12-09',
  ...over,
})

describe('buildBrief', () => {
  it('reads colours, fonts, voice, music, style, destination and notes from state', () => {
    const b = buildBrief(reel())
    expect(b.colors['accent']).toBe('#ff5500')
    expect(b.typography['heading']?.family).toBe('Inter')
    expect(b.typography['body']?.family).toBe('Georgia')
    expect(b.audio).toEqual({
      voice: { id: 'sample:arlo', speed: 1.1 },
      music: 'generated',
      captions: true,
    })
    expect(b.style).toBe('clean-motion')
    expect(b.source).toMatchObject({
      kind: 'video',
      destination: 'instagram-reel',
      brandKit: 'Acme',
    })
    expect(b.motion.pace).toBe('fast')
    expect(b.layout).toMatch(/1080x1920.*portrait/)
    expect(b.layout).toMatch(/one big word per scene/)
    expect(b.notes.tone).toMatch(/Friendly/)
    expect(b.notes.tone).toMatch(/playful/)
    expect(b.notes.overview).toBe('Accent only on key words')
  })
  it('omits what the generation does not have instead of inventing it', () => {
    const b = buildBrief(
      reel({
        kit: undefined,
        notes: [],
        settings: GenerationSettings.parse({ kind: 'video', destination: 'instagram-reel' }),
      }),
    )
    expect(b.colors).toEqual({})
    expect(b.typography).toEqual({})
    expect(b.motion).toEqual({})
    expect(b.audio).toEqual({ voice: null, music: null, captions: false })
    expect(b.source.brandKit).toBeNull()
    const md = briefMarkdown(reel({ kit: undefined, notes: [] }))
    expect(md).not.toMatch(/^## (Colors|Typography)/m)
  })
  it('gives the same output for the same input', () => {
    expect(briefMarkdown(reel())).toBe(briefMarkdown(reel()))
  })
  it('puts the date only in the Source section', () => {
    const md = briefMarkdown(reel())
    expect(md.match(/2026-12-09/g)).toHaveLength(1)
    expect(md.split('## Source')[1]).toContain('2026-12-09')
  })
  it('parses back to what was built', () => {
    const r = parseBrief(briefMarkdown(reel()))
    expect(r.ok && r.brief).toEqual(buildBrief(reel()))
  })
})

describe('colour and font notes (what applyBrief seeds, and what the agent may note)', () => {
  it('turns "colors:" and "fonts:" notes into tokens when there is no brand kit', () => {
    const b = buildBrief(
      reel({
        kit: undefined,
        notes: ['colors: primary #C2410C, soft tint #faf7f2', 'fonts: heading Poppins, body Lora'],
      }),
    )
    expect(b.colors).toEqual({ primary: '#c2410c', 'soft-tint': '#faf7f2' })
    expect(b.typography).toEqual({ heading: { family: 'Poppins' }, body: { family: 'Lora' } })
    expect(b.notes.overview).toBe('')
  })
  it('lets the brand kit win over notes', () => {
    const b = buildBrief(reel({ notes: ['colors: primary #000001', 'fonts: heading Comic'] }))
    expect(b.colors['primary']).toBe('#112233')
    expect(b.typography['heading']?.family).toBe('Inter')
  })
  it('keeps a colour note without a valid hex code as an overview line', () => {
    const b = buildBrief(reel({ kit: undefined, notes: ['colors: warm orange'] }))
    expect(b.colors).toEqual({})
    expect(b.notes.overview).toBe('colors: warm orange')
  })
})

describe('DESIGN.md lint (official @google/design.md 0.4.0, dev only)', () => {
  it('finds no errors in a built brief, extra sections included', () => {
    const report = lint(briefMarkdown(reel()))
    expect(report.summary.errors).toBe(0)
    expect(report.sections).toEqual(expect.arrayContaining(['Overview', 'Audio', 'Source']))
    console.info(
      'design.md lint findings:',
      report.summary,
      report.findings.map((f) => f.rule),
    )
  })
})
