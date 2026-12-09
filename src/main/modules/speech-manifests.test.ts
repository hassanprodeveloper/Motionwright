import { describe, expect, it } from 'vitest'
import type { ModuleManifest } from '@shared/modules'
import { PlatformKey } from '@shared/modules'
import { loadManifests } from './registry'

const byId = (id: string): ModuleManifest => {
  const m = loadManifests().find((x) => x.id === id)
  if (!m) throw new Error(`No manifest ${id}`)
  return m
}
const artifacts = (m: ModuleManifest) =>
  m.delivery.kind === 'download' ? Object.entries(m.delivery.artifacts) : []

describe('speech module manifests (ADR 0017)', () => {
  const ids = ['speech-runtime', 'kokoro-voices', 'whisper-small-en']

  it('exist, are optional and have an exact pinned version', () => {
    for (const id of ids) {
      const m = byId(id)
      expect(m.required).toBe(false)
      expect(m.version).toMatch(/^\d+\.\d+\.\d+(\.\d+)?$/)
      expect(m.license.length).toBeGreaterThan(0)
    }
  })

  it('cover all three supported machines', () => {
    for (const id of ids)
      expect(
        artifacts(byId(id))
          .map(([k]) => k)
          .sort(),
      ).toEqual([...PlatformKey.options].sort())
  })

  it('pin every download with https, sha-256 and a size, and never use latest', () => {
    for (const id of ids)
      for (const [, a] of artifacts(byId(id))) {
        for (const f of [a, ...(a.extras ?? [])]) {
          expect(f.url.startsWith('https://')).toBe(true)
          expect(f.sha256).toMatch(/^[a-f0-9]{64}$/)
          expect(f.sizeBytes).toBeGreaterThan(0)
          expect(f.url).not.toMatch(/latest|\/main\/|\/master\//)
        }
      }
  })

  it('install the same wheels on every platform, matching its own platform tag', () => {
    const wheels = (key: string) =>
      (artifacts(byId('speech-runtime')).find(([k]) => k === key)?.[1].extras ?? []).map((e) =>
        e.path.replace('wheels/', '').split('-').slice(0, 2).join('-'),
      )
    const mac = wheels('darwin-x64').sort()
    expect(mac.length).toBeGreaterThan(25)
    expect(wheels('darwin-arm64').sort()).toEqual(mac)
    expect(wheels('win32-x64').sort()).toEqual(mac)
    const win = artifacts(byId('speech-runtime')).find(([k]) => k === 'win32-x64')?.[1]
    expect(win?.extras?.some((e) => e.path.includes('win_amd64'))).toBe(true)
    expect(win?.binPath).toBe('python/python.exe')
  })

  it('records the GPL parts as separate downloaded programs', () => {
    expect(byId('speech-runtime').license).toMatch(/GPL-3\.0.*separate/i)
    const wheels = artifacts(byId('speech-runtime'))[0]?.[1].extras ?? []
    expect(wheels.some((e) => e.path.includes('phonemizer'))).toBe(true)
    expect(wheels.some((e) => e.path.includes('espeakng_loader'))).toBe(true)
  })

  it('gives the runtime a long health timeout: the first import of the native libraries is slow (seen in the real app)', () => {
    expect(byId('speech-runtime').health.timeoutMs).toBeGreaterThanOrEqual(60_000)
  })

  it('model modules are data only and healthy when their file exists', () => {
    expect(byId('kokoro-voices').health.fileOnly).toBe(true)
    expect(byId('whisper-small-en').health.fileOnly).toBe(true)
  })
})
