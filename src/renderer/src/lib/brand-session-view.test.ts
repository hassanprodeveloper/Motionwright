import { describe, expect, it } from 'vitest'
import type { BrandDraft, Candidate } from '@shared/brand-session'
import {
  candidateLabel,
  fitSize,
  previewDraft,
  saveState,
  sourceLabel,
  shouldReload,
} from './brand-session-view'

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
  tone: 'warm',
  sources: {},
}

describe('fitSize', () => {
  it('shrinks the long side to 512 and keeps the ratio', () => {
    expect(fitSize(2048, 1024)).toEqual({ width: 512, height: 256 })
    expect(fitSize(1000, 4000)).toEqual({ width: 128, height: 512 })
  })
  it('never enlarges and never returns zero', () => {
    expect(fitSize(64, 32)).toEqual({ width: 64, height: 32 })
    expect(fitSize(5000, 1).height).toBe(1)
    expect(fitSize(0, 0)).toEqual({ width: 512, height: 512 })
  })
})

describe('sourceLabel', () => {
  it('names where a colour came from', () => {
    expect(sourceLabel('colors.primary', 'logo')).toBe('From your logo')
    expect(sourceLabel('colors.primary', 'site')).toBe('From the site')
    expect(sourceLabel('colors.text', 'neutral')).toBe('White, black or grey')
  })
  it('marks a font found on the site, and any other as suggested with what the user must do', () => {
    expect(sourceLabel('fonts.heading', 'site')).toBe('Found on site')
    expect(sourceLabel('fonts.body', 'model')).toMatch(/Suggested.*installed.*upload/i)
    expect(sourceLabel('fonts.body', 'user')).toBe('Typed by you')
  })
  it('labels text fields and a missing source', () => {
    expect(sourceLabel('tone', 'description')).toBe('From your description')
    expect(sourceLabel('name', 'model')).toBe('Suggested')
    expect(sourceLabel('name', undefined)).toBe('')
  })
})

describe('candidateLabel', () => {
  it('says whose a logo is', () => {
    const c: Candidate = {
      id: 'a',
      kind: 'icon',
      host: 'acme.example',
      file: 'a.png',
      previewUrl: 'x',
    }
    expect(candidateLabel(c)).toBe('From acme.example')
    expect(candidateLabel({ ...c, kind: 'upload', host: undefined })).toBe('Your upload')
  })
})

describe('saveState', () => {
  it('disables Save with a plain reason while the draft is invalid', () => {
    expect(saveState({ ...full, name: '' })).toEqual({
      isDisabled: true,
      reason: 'Give the kit a name.',
    })
    expect(saveState({ ...full, colors: {} }).reason).toBe('Choose a primary colour.')
  })
  it('enables Save for a complete draft', () => {
    expect(saveState(full)).toEqual({ isDisabled: false })
  })
})

describe('previewDraft', () => {
  it('fills the gaps with the editor defaults so the live preview always draws', () => {
    const p = previewDraft({ colors: {}, fonts: {}, sources: {} })
    expect(p.primary).toMatch(/^#/)
    expect(p.headingFamily).toBe('sans-serif')
    expect(previewDraft(full)).toMatchObject({
      name: 'Acme',
      accent: '#ff5500',
      bodyFamily: 'Georgia',
      tone: 'warm',
    })
  })
})

describe('shouldReload', () => {
  const block = {
    type: 'block',
    generationId: 'a',
    block: { type: 'text', id: 'x', role: 'agent', text: 'hi' },
  } as const
  it('reloads the panel when this session changed its chat or finished a turn', () => {
    expect(shouldReload(block, 'a')).toBe(true)
    expect(shouldReload({ type: 'status', generationId: 'a', status: 'idle' }, 'a')).toBe(true)
    expect(shouldReload({ type: 'patch', generationId: 'a', id: 'x', patch: {} }, 'a')).toBe(true)
  })
  it('ignores other sessions and the thinking status', () => {
    expect(shouldReload(block, 'b')).toBe(false)
    expect(shouldReload({ type: 'status', generationId: 'a', status: 'thinking' }, 'a')).toBe(false)
  })
})
