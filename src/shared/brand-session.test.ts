import { describe, expect, it } from 'vitest'
import { TOOL_NAMES, toolsForScope } from './agent-tools'
import type { BrandDraft } from './brand-session'
import { ProposePatch, brandSessionTools, draftProblems } from './brand-session'
import { ipcContract } from './ipc/contract'

const full: BrandDraft = {
  name: 'Acme',
  colors: {
    primary: '#112233',
    secondary: '#223344',
    accent: '#ff5500',
    background: '#ffffff',
    text: '#000000',
  },
  fonts: { heading: 'Inter', body: 'Georgia' },
  sources: {},
}

describe('brand session schemas', () => {
  it('has the brand-session channels in the contract', () => {
    const names = Object.keys(ipcContract).filter((c) => c.startsWith('brandsession:'))
    expect(names.sort()).toEqual(
      [
        'create',
        'list',
        'draft',
        'uploadLogo',
        'submitRaster',
        'pickCandidate',
        'addFont',
        'edit',
        'leave',
        'discard',
      ]
        .map((n) => `brandsession:${n}`)
        .sort(),
    )
  })
  it('accepts a patch with hex colours and refuses a colour name', () => {
    expect(ProposePatch.safeParse({ colors: { primary: '#aabbcc' } }).success).toBe(true)
    expect(ProposePatch.safeParse({ colors: { primary: 'red' } }).success).toBe(false)
  })
  it('save is a user button: no save tool exists for the agent', () => {
    expect(Object.keys(brandSessionTools)).toEqual([
      'analyze_logo',
      'read_site_brand',
      'propose_kit',
      'audit_logo',
      'use_font',
      'propose_logo',
      'suggest_palette',
      'tint_scale',
    ])
    expect(TOOL_NAMES.some((n) => /save/.test(n))).toBe(false)
  })
  it('lists why a draft cannot be saved', () => {
    expect(draftProblems(full)).toEqual([])
    expect(draftProblems({ ...full, name: ' ' })).toEqual(['Give the kit a name.'])
    expect(draftProblems({ ...full, colors: {}, fonts: {} }).length).toBe(6)
  })
})

describe('toolsForScope', () => {
  it('gives a brand kit session only the chat tools and its own three', () => {
    expect(toolsForScope('brand-kit').sort()).toEqual(
      [
        'show_form',
        'show_choices',
        'ask_questions',
        'record_decision',
        'analyze_logo',
        'read_site_brand',
        'propose_kit',
        'audit_logo',
        'propose_logo',
        'use_font',
        'suggest_palette',
        'tint_scale',
      ].sort(),
    )
  })
  it('never offers the logo and kit tools to a generation (it reads sites, spec 024)', () => {
    const g = toolsForScope('generation')
    expect(g).toContain('render')
    for (const n of ['analyze_logo', 'propose_kit']) expect(g).not.toContain(n)
  })
})
