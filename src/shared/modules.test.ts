import { describe, expect, it } from 'vitest'
import { MachineInfo, ModuleManifest, ModuleView, platformKey } from './modules'

const download = {
  id: 'browser',
  name: 'Browser engine',
  capability: 'renderer',
  version: '158.0.8127.107',
  license: 'BSD-3-Clause',
  source: 'https://googlechromelabs.github.io/chrome-for-testing/',
  required: true,
  sizeBytes: 100,
  delivery: {
    kind: 'download',
    artifacts: {
      'darwin-arm64': {
        url: 'https://example.com/a.zip',
        sha256: 'a'.repeat(64),
        sizeBytes: 100,
        archive: 'zip',
        binPath: 'chrome-headless-shell',
      },
    },
  },
  health: { args: ['--version'], expect: '^Chrome' },
}

describe('ModuleManifest', () => {
  it('accepts a download module and a bundled module', () => {
    expect(ModuleManifest.safeParse(download).success).toBe(true)
    const bundled = {
      ...download,
      id: 'hyperframes',
      delivery: { kind: 'bundled', packageName: 'hyperframes', bin: 'bin/hyperframes.mjs' },
    }
    expect(ModuleManifest.safeParse(bundled).success).toBe(true)
  })

  it('rejects "latest" and range versions', () => {
    for (const version of ['latest', '^1.2.3', '1.2'])
      expect(ModuleManifest.safeParse({ ...download, version }).success).toBe(false)
  })

  it('rejects a bad sha256 and an unknown platform key', () => {
    const art = download.delivery.artifacts['darwin-arm64']
    const bad = {
      ...download,
      delivery: { kind: 'download', artifacts: { 'darwin-arm64': { ...art, sha256: 'xyz' } } },
    }
    expect(ModuleManifest.safeParse(bad).success).toBe(false)
    const unknown = { ...download, delivery: { kind: 'download', artifacts: { 'linux-x64': art } } }
    expect(ModuleManifest.safeParse(unknown).success).toBe(false)
  })
})

describe('platformKey', () => {
  it('maps supported machines and rejects others', () => {
    expect(platformKey('darwin', 'arm64')).toBe('darwin-arm64')
    expect(platformKey('darwin', 'x64')).toBe('darwin-x64')
    expect(platformKey('win32', 'x64')).toBe('win32-x64')
    expect(platformKey('linux', 'x64')).toBeUndefined()
    expect(platformKey('win32', 'arm64')).toBeUndefined()
  })
})

describe('views', () => {
  it('parses a ModuleView and MachineInfo', () => {
    expect(
      ModuleView.safeParse({
        id: 'browser',
        name: 'Browser engine',
        purpose: 'Renders compositions',
        version: '1.0.0',
        license: 'MIT',
        required: true,
        sizeBytes: 1,
        state: 'downloading',
        progress: { doneBytes: 1, totalBytes: 2 },
      }).success,
    ).toBe(true)
    expect(
      MachineInfo.safeParse({ os: 'darwin', arch: 'arm64', ramBytes: 1, freeDiskBytes: 1 }).success,
    ).toBe(true)
  })
})
