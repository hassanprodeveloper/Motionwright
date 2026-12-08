import { describe, expect, it } from 'vitest'
import { MessageBlock } from './blocks'
import { Checks, Finding } from './checks'
import { StylePack } from './style'
import { Version } from './version'

const pack = {
  id: 'clean-motion',
  name: 'Clean motion',
  description: 'Calm, spacious, one accent colour.',
  swatch: ['#112233', '#ffffff', '#ff5500'],
  licence: 'Original',
  source: 'Written for Motionwright',
}

describe('StylePack', () => {
  it('accepts a pack with three swatch colours', () => {
    expect(StylePack.safeParse(pack).success).toBe(true)
  })
  it('rejects a bad id, two swatch colours and a non-colour', () => {
    expect(StylePack.safeParse({ ...pack, id: 'Clean Motion' }).success).toBe(false)
    expect(StylePack.safeParse({ ...pack, swatch: ['#112233', '#ffffff'] }).success).toBe(false)
    expect(StylePack.safeParse({ ...pack, swatch: ['red', '#fff', '#000'] }).success).toBe(false)
  })
})

describe('Finding and Checks', () => {
  it('accepts a finding with an optional hint, file and line', () => {
    const f = {
      code: 'x',
      severity: 'error',
      message: 'm',
      fixHint: 'h',
      file: 'index.html',
      line: 3,
    }
    expect(Finding.safeParse(f).success).toBe(true)
    expect(Finding.safeParse({ code: 'x', severity: 'info', message: 'm' }).success).toBe(false)
  })
  it('allows at most 5 messages', () => {
    const base = { errors: 0, warnings: 0, fixed: 0 }
    expect(Checks.safeParse({ ...base, messages: ['a', 'b', 'c', 'd', 'e'] }).success).toBe(true)
    expect(Checks.safeParse({ ...base, messages: ['a', 'b', 'c', 'd', 'e', 'f'] }).success).toBe(
      false,
    )
  })
})

describe('checks and previews on existing schemas', () => {
  const checks = { errors: 0, warnings: 1, fixed: 2, messages: ['note'] }
  it('lets a version carry checks, optional', () => {
    const v = { id: 'v1', number: 1, stage: 'draft', createdAt: 'n', draftFile: 'd.mp4' }
    expect(Version.parse({ ...v, checks }).checks).toEqual(checks)
    expect(Version.parse(v).checks).toBeUndefined()
  })
  it('lets a result block carry checks, optional', () => {
    const r = {
      type: 'result',
      id: 'r',
      stage: 'draft',
      versionId: 'v1',
      file: 'd.mp4',
      width: 1,
      height: 1,
    }
    expect(MessageBlock.parse({ ...r, checks })).toMatchObject({ checks })
    expect(MessageBlock.safeParse(r).success).toBe(true)
  })
  it('lets a select option carry a description and a swatch', () => {
    const option = {
      value: 'a',
      label: 'A',
      description: 'd',
      swatch: ['#000000', '#111111', '#222222'],
    }
    const form = {
      type: 'form',
      id: 'f',
      title: 't',
      submitLabel: 's',
      isSubmitted: false,
      fields: [{ kind: 'select', name: 'style', label: 'Style', options: [option] }],
    }
    const parsed = MessageBlock.parse(form)
    expect(JSON.stringify(parsed)).toContain('"swatch"')
  })
})
