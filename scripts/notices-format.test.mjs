import { describe, expect, it } from 'vitest'
import {
  checkLicences,
  copyrightLine,
  flatten,
  groupByText,
  licenceIds,
  noticeSection,
  table,
} from './notices-format.mjs'

const row = (name, license, version = '1.0.0') => ({ name, version, license })

describe('licenceIds', () => {
  it('splits SPDX expressions', () => {
    expect(licenceIds('(BSD-2-Clause AND MIT)')).toEqual(['BSD-2-Clause', 'MIT'])
    expect(licenceIds('MIT OR Apache-2.0')).toEqual(['MIT', 'Apache-2.0'])
    expect(licenceIds('')).toEqual([])
  })
})

describe('flatten', () => {
  it('pairs versions with paths and sorts', () => {
    const rows = flatten({
      MIT: [{ name: 'b', versions: ['1.0.0', '2.0.0'], paths: ['/p1', '/p2'], homepage: 'h' }],
      ISC: [{ name: 'a', versions: ['3.0.0'], paths: ['/pa'] }],
    })
    expect(rows.map((r) => `${r.name}@${r.version}:${r.dir}`)).toEqual([
      'a@3.0.0:/pa',
      'b@1.0.0:/p1',
      'b@2.0.0:/p2',
    ])
  })
})

describe('checkLicences', () => {
  it('accepts permissive licences', () => {
    expect(checkLicences([row('a', 'MIT'), row('b', '(MIT AND Zlib)'), row('c', '0BSD')])).toEqual(
      [],
    )
  })
  it('fails on a missing licence', () => {
    expect(checkLicences([row('a', '')])).toEqual(['a@1.0.0: no licence'])
    expect(checkLicences([row('a', 'Unknown')])).toEqual(['a@1.0.0: no licence'])
  })
  it('fails on an unknown licence id', () => {
    expect(checkLicences([row('a', 'Made-Up-1.0')])).toEqual([
      'a@1.0.0: unknown licence Made-Up-1.0',
    ])
  })
  it.each(['GPL-3.0-only', 'GPL-2.0-or-later', 'AGPL-3.0', 'SSPL-1.0', 'CC-BY-NC-4.0'])(
    'denies %s',
    (id) => {
      expect(checkLicences([row('a', id)])).toEqual([`a@1.0.0: denied licence ${id}`])
    },
  )
  it('denies a GPL id inside an expression', () => {
    expect(checkLicences([row('a', 'MIT AND GPL-3.0-only')])).toHaveLength(1)
  })
  it('allows LGPL only for the commented allowlist entries', () => {
    expect(checkLicences([row('@img/sharp-libvips-darwin-x64', 'LGPL-3.0-or-later')])).toEqual([])
    expect(checkLicences([row('other', 'LGPL-3.0-or-later')])).toEqual([
      'other@1.0.0: unknown licence LGPL-3.0-or-later',
    ])
  })
  it('does not let an allowlist entry cover a GPL id', () => {
    expect(checkLicences([row('@img/sharp-libvips-x', 'GPL-3.0-only')])).toHaveLength(1)
  })
  it('every allowlist entry has a reason', async () => {
    const { ALLOW } = await import('./notices-format.mjs')
    for (const a of ALLOW) expect(a.why.length).toBeGreaterThan(20)
  })
})

describe('copyrightLine', () => {
  it('finds the holder line', () => {
    expect(copyrightLine('MIT License\n\nCopyright (c) 2020 Jane\n\nPermission')).toBe(
      'Copyright (c) 2020 Jane',
    )
    expect(copyrightLine('no holder here')).toBeUndefined()
  })
})

describe('table and notice section', () => {
  it('escapes pipes in cells', () => {
    expect(table([{ name: 'a|b', version: '1', license: 'MIT', use: 'x' }])).toContain('a\\|b')
  })
  it('prints a licence text once for packages that share it', () => {
    const e = (name) => ({
      name,
      version: '1',
      license: 'MIT',
      text: 'Same text',
      copyright: `(c) ${name}`,
    })
    expect(groupByText([e('a'), e('b')])).toHaveLength(1)
    const out = noticeSection([e('a'), e('b')])
    expect(out.match(/Same text/g)).toHaveLength(1)
    expect(out).toContain('a 1 (MIT)')
    expect(out).toContain('(c) b')
  })
})
