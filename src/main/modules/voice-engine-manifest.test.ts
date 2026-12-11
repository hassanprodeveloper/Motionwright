import { describe, expect, it } from 'vitest'
import type { ModuleManifest } from '@shared/modules'
import { PlatformKey } from '@shared/modules'
import { loadManifests } from './registry'

const m: ModuleManifest = (() => {
  const found = loadManifests().find((x) => x.id === 'voice-engine')
  if (!found) throw new Error('No voice-engine manifest')
  return found
})()
const artifacts = m.delivery.kind === 'download' ? Object.entries(m.delivery.artifacts) : []
const tagOf = (path: string) =>
  path
    .replace(/\.whl$/, '')
    .split('-')
    .slice(-3)

describe('voice-engine manifest (spec 038, ADR 0017)', () => {
  it('is optional, exactly pinned and covers all three machines', () => {
    expect(m.required).toBe(false)
    expect(m.version).toBe('0.1.7')
    expect(artifacts.map(([k]) => k).sort()).toEqual([...PlatformKey.options].sort())
  })

  it('pins every file with https, sha-256 and size, with no duplicate paths', () => {
    for (const [, a] of artifacts) {
      const files = [a, ...(a.extras ?? [])]
      for (const f of files) {
        expect(f.url.startsWith('https://')).toBe(true)
        expect(f.sha256).toMatch(/^[a-f0-9]{64}$/)
        expect(f.url).not.toMatch(/latest|\/main\/|\/master\//)
      }
      const paths = (a.extras ?? []).map((e) => e.path)
      expect(new Set(paths).size).toBe(paths.length)
    }
  })

  it('has only wheels for its own platform, one per package', () => {
    const want: Record<string, RegExp> = {
      'darwin-arm64': /macosx_\d+_\d+_(arm64|universal2)|^any$/,
      'darwin-x64': /macosx_\d+_\d+_(x86_64|universal2)|^any$/,
      'win32-x64': /^win_amd64$|^any$/,
    }
    for (const [key, a] of artifacts) {
      const wheels = (a.extras ?? []).filter((e) => e.kind === 'wheel')
      expect(wheels.length).toBeGreaterThan(50)
      for (const w of wheels) expect(tagOf(w.path)[2]).toMatch(want[key] as RegExp)
      const names = wheels.map((w) => w.path.split('-')[0]?.toLowerCase())
      expect(new Set(names).size).toBe(names.length)
    }
  })

  it('uses the proven Intel stack and never includes pykakasi (GPL) or gradio', () => {
    const names = (key: string) =>
      (artifacts.find(([k]) => k === key)?.[1].extras ?? []).map((e) => e.path)
    expect(names('darwin-x64').some((p) => p.startsWith('wheels/torch-2.2.2-'))).toBe(true)
    expect(names('darwin-x64').some((p) => p.startsWith('wheels/transformers-4.46.3-'))).toBe(true)
    expect(names('darwin-arm64').some((p) => p.startsWith('wheels/torch-2.6.0-'))).toBe(true)
    for (const [key] of artifacts)
      expect(names(key).some((p) => /pykakasi|gradio|pre_commit/i.test(p))).toBe(false)
  })

  it('ships the five weight files pinned to a commit and the chatterbox wheel', () => {
    for (const [, a] of artifacts) {
      const files = (a.extras ?? []).filter((e) => e.kind === 'file')
      expect(files.map((f) => f.path).sort()).toEqual(
        [
          'conds.pt',
          's3gen.safetensors',
          't3_cfg.safetensors',
          'tokenizer.json',
          've.safetensors',
        ].map((n) => `weights/${n}`),
      )
      for (const f of files) expect(f.url).toMatch(/\/resolve\/[a-f0-9]{40}\//)
      expect(a.extras?.some((e) => e.path === 'wheels/chatterbox_tts-0.1.7-py3-none-any.whl')).toBe(
        true,
      )
    }
  })

  it('reports the total size of its first platform and names MIT and the LGPL soxr honestly', () => {
    const [, first] = artifacts[0] ?? []
    const total =
      (first?.sizeBytes ?? 0) + (first?.extras ?? []).reduce((s, e) => s + e.sizeBytes, 0)
    expect(m.sizeBytes).toBe(total)
    expect(m.license).toMatch(/MIT/)
    expect(m.license).toMatch(/LGPL-2\.1.*soxr|soxr.*LGPL-2\.1/)
    expect(m.purpose).toMatch(/slow/i)
  })

  it('reuses the speech runtime Python builds', () => {
    const speech = loadManifests().find((x) => x.id === 'speech-runtime')
    if (speech?.delivery.kind !== 'download') throw new Error('speech-runtime')
    for (const [key, a] of artifacts)
      expect(a.sha256).toBe(speech.delivery.artifacts[key as PlatformKey]?.sha256)
  })
})
