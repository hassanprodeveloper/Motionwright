import { describe, expect, it } from 'vitest'
import type { ModuleManifest } from '@shared/modules'
import { loadManifests, resolveArtifact } from './registry'

const art = {
  url: 'https://e.com/a.zip',
  sha256: 'a'.repeat(64),
  sizeBytes: 1,
  archive: 'zip' as const,
  binPath: 'x',
}
const manifest = (extra: Partial<ModuleManifest> = {}): ModuleManifest => ({
  id: 'm',
  name: 'M',
  capability: 'c',
  purpose: '',
  version: '1.0.0',
  license: 'MIT',
  source: 'https://e.com',
  required: true,
  sizeBytes: 1,
  delivery: { kind: 'download', artifacts: { 'darwin-arm64': art } },
  health: { args: ['-v'], expect: '.' },
  ...extra,
})

describe('resolveArtifact', () => {
  it('returns the artifact for this machine', () => {
    expect(resolveArtifact(manifest(), 'darwin', 'arm64')).toEqual({
      kind: 'download',
      artifact: art,
    })
  })
  it('says unavailable on a machine without an artifact', () => {
    expect(resolveArtifact(manifest(), 'win32', 'x64')).toEqual({ kind: 'unavailable' })
    expect(resolveArtifact(manifest(), 'linux', 'x64')).toEqual({ kind: 'unavailable' })
  })
  it('bundled modules are available everywhere', () => {
    const m = manifest({ delivery: { kind: 'bundled', packageName: 'p', bin: 'b' } })
    expect(resolveArtifact(m, 'win32', 'x64').kind).toBe('bundled')
  })
})

describe('loadManifests', () => {
  it('validates every shipped manifest and rejects duplicate ids', () => {
    const list = loadManifests()
    expect(list.length).toBeGreaterThan(0)
    expect(new Set(list.map((m) => m.id)).size).toBe(list.length)
  })
  it('ships ffprobe: Hyperframes cannot finish a render without it', () => {
    const probe = loadManifests().find((m) => m.id === 'ffprobe')
    expect(probe?.required).toBe(true)
    for (const [platform, arch] of [
      ['darwin', 'arm64'],
      ['darwin', 'x64'],
      ['win32', 'x64'],
    ] as const)
      expect(resolveArtifact(probe!, platform, arch).kind).toBe('download')
  })
})

describe('voice-pack manifest', () => {
  it('is an optional voice module with an honest licence, on every platform', () => {
    const pack = loadManifests().find((m) => m.id === 'voice-pack')
    expect(pack).toMatchObject({ capability: 'voice', required: false, version: '1.0.0' })
    expect(pack?.license).toMatch(/^Unconfirmed/)
    expect(pack?.health.fileOnly).toBe(true)
    for (const [platform, arch] of [
      ['darwin', 'arm64'],
      ['darwin', 'x64'],
      ['win32', 'x64'],
    ] as const) {
      const how = resolveArtifact(pack!, platform, arch)
      expect(how.kind).toBe('download')
      if (how.kind === 'download') expect(how.artifact.archive).toBe('zip')
    }
  })
})
