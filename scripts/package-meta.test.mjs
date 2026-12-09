import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
const licence = readFileSync('LICENSE', 'utf8')

describe('package metadata', () => {
  it('declares the SPDX id that the LICENSE file contains', () => {
    expect(pkg.license).toBe('Apache-2.0')
    expect(licence).toContain('Apache License')
    expect(licence).toContain('Version 2.0, January 2004')
  })
  it('stays private so an accidental npm publish fails', () => {
    expect(pkg.private).toBe(true)
  })
  it('has author, homepage and a repository, with the version unchanged', () => {
    expect(pkg.author).toBeTruthy()
    expect(pkg.homepage).toMatch(/^https:\/\//)
    expect(pkg.repository.url).toMatch(/Motionwright\.git$/)
    expect(pkg.version).toBe('0.1.0')
  })
  it('pins the release-preparation dev dependencies exactly', () => {
    expect(pkg.devDependencies['electron-builder']).toBe('26.18.0')
    expect(pkg.devDependencies.ajv).toBe('8.20.0')
    expect(pkg.dependencies['electron-builder']).toBeUndefined()
  })
})
