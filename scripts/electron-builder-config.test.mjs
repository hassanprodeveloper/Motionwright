import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import Ajv from 'ajv'
import { parse } from 'yaml'
import { describe, expect, it } from 'vitest'

// Validates electron-builder.yml against the tool's own JSON Schema. No packager is started:
// only app-builder-lib's scheme.json file is read.
const text = readFileSync('electron-builder.yml', 'utf8')
const config = parse(text)
const requireFromBuilder = createRequire(
  createRequire(import.meta.url).resolve('electron-builder/package.json'),
)
const schema = requireFromBuilder('app-builder-lib/scheme.json')

describe('electron-builder.yml', () => {
  it('is valid against the scheme.json of the pinned electron-builder', () => {
    expect(
      JSON.parse(readFileSync('package.json', 'utf8')).devDependencies['electron-builder'],
    ).toBe('26.18.0')
    const ajv = new Ajv({ allErrors: true, strict: false })
    const validate = ajv.compile(schema)
    expect(validate(config), JSON.stringify(validate.errors, null, 2)).toBe(true)
  })
  it('fails on an unknown key (the schema forbids extra properties)', () => {
    const validate = new Ajv({ strict: false }).compile(schema)
    expect(validate({ ...config, notAnOption: true })).toBe(false)
    expect(validate({ ...config, mac: { ...config.mac, identiti: null } })).toBe(false)
  })
  it('never publishes', () => {
    expect(config.publish).toBeNull()
  })
  it('has the required shape', () => {
    expect(config.appId).toMatch(/^[a-z][\w-]*(\.[\w-]+)+$/)
    expect(config.productName).toBe('Motionwright')
    expect(config.directories).toEqual({ buildResources: 'build', output: 'release' })
    expect(config.asar).toBe(true)
    expect(config.npmRebuild).toBe(false)
  })
  it('targets macOS dmg and zip for arm64 and x64, Windows nsis for x64', () => {
    const arches = (t) => config.mac.target.find((x) => x.target === t).arch
    expect(arches('dmg')).toEqual(['arm64', 'x64'])
    expect(arches('zip')).toEqual(['arm64', 'x64'])
    expect(config.win.target).toEqual([{ target: 'nsis', arch: ['x64'] }])
  })
  it('leaves signing to the CI command line: no identity here, hardened runtime and notarize off', () => {
    expect(config.mac.identity).toBeUndefined()
    expect(config.mac.hardenedRuntime).toBe(false)
    expect(config.mac.notarize).toBeUndefined()
  })
  it('has entitlements for the signed build (JIT, native libraries, microphone)', () => {
    const plist = readFileSync('build/entitlements.mac.plist', 'utf8')
    for (const key of ['allow-jit', 'allow-unsigned-executable-memory', 'disable-library-validation', 'audio-input'])
      expect(plist).toContain(key)
  })
  it('points at build assets that exist', () => {
    const files = [
      config.mac.icon,
      config.win.icon,
      config.dmg.background,
      config.nsis.installerHeader,
      config.nsis.installerSidebar,
    ]
    for (const f of files) expect(() => readFileSync(f), f).not.toThrow()
  })
  it('holds no token, certificate, password or secret name', () => {
    const code = text.replace(/^\s*#.*$/gm, '').replace(/\s#.*$/gm, '')
    expect(code).not.toMatch(
      /cscLink|cscKeyPassword|certificate|\.p12|\.pfx|GH_TOKEN|GITHUB_TOKEN|APPLE_|password|secret|token/i,
    )
  })
})
