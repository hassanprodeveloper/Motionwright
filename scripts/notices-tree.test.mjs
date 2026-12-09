import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { readClosure } from './lockfile-closure.mjs'
import { checkLicences } from './notices-format.mjs'

// Checks the committed docs against pnpm-lock.yaml, so a dependency change without a regenerated
// docs/THIRD-PARTY.md and NOTICE fails here. Regenerate with: node scripts/notices.mjs
const doc = readFileSync('docs/THIRD-PARTY.md', 'utf8')
const notice = readFileSync('NOTICE', 'utf8')
const closure = readClosure()

const generated = doc.split('<!-- generated:start')[1] ?? ''
const rows = generated
  .split('\n')
  .filter((l) => l.startsWith('| ') && !l.startsWith('| Package') && !l.startsWith('| ---'))
  .map((l) => l.split(' | ').map((c) => c.replace(/^\| /, '').replace(/ \|$/, '')))
  .map(([name, version, license]) => ({ name, version, license }))

describe('production dependency notices', () => {
  it('lists every production package of the lockfile for the supported machines', () => {
    const listed = new Set(rows.map((r) => `${r.name}@${r.version}`))
    const missing = closure.filter((p) => !listed.has(`${p.name}@${p.version}`))
    expect(missing).toEqual([])
    expect(closure.length).toBeGreaterThan(200)
  })
  it('has a known, allowed licence for each package (no GPL, AGPL, SSPL, non-commercial)', () => {
    expect(checkLicences(rows.filter((r) => closure.some((p) => p.name === r.name)))).toEqual([])
  })
  it('limits LGPL to the sharp native packages (downloaded programs, named "Name (id)", are listed separately)', () => {
    const lgpl = rows.filter((r) => r.license.includes('LGPL') && !/\([a-z-]+\)$/.test(r.name))
    expect(lgpl.length).toBeGreaterThan(0)
    for (const r of lgpl) expect(r.name.startsWith('@img/sharp-')).toBe(true)
  })
  it('names every package in NOTICE', () => {
    const missing = closure.filter((p) => !notice.includes(`${p.name} ${p.version} (`))
    expect(missing).toEqual([])
  })
  it('credits the adapted MIT text and keeps the app licence line', () => {
    expect(notice).toContain('Jake Schincariol')
    expect(notice).toContain('Apache License, Version 2.0')
  })
})
