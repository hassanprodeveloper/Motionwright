import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { MAX_PLATFORM_GUIDE_CHARS, PlatformPack } from '@shared/platform'

const dir = 'resources/platforms/youtube'
const read = (f: string): string => readFileSync(`${dir}/${f}`, 'utf8')
const pack = PlatformPack.parse(JSON.parse(read('pack.json')))

describe('bundled YouTube pack', () => {
  it('names its licence, pinned commit and per-file origin', () => {
    expect(pack.licence).toBe('MIT')
    expect(pack.source.commit).toBe('a2feb2104981a375ffd4f87ee04f4f5344ac43c6')
    expect(pack.destinations).toEqual(['youtube-video', 'youtube-short'])
    for (const f of pack.files) {
      expect(f.origin.length).toBeGreaterThan(0)
      expect(f.licence).toBe('MIT')
    }
  })
  it('keeps the upstream licence text with its copyright line', () => {
    const text = read('LICENSE-youtube-agent-skill')
    expect(text).toContain('MIT License')
    expect(text).toContain('Copyright (c) 2026 Jake Schincariol')
  })
  it('has a guide inside the cap that separates craft advice from rules', () => {
    const guide = read('guide.md')
    expect(guide.length).toBeLessThanOrEqual(MAX_PLATFORM_GUIDE_CHARS)
    expect(guide).toMatch(/craft advice/i)
    expect(guide).toMatch(/unverified/i)
    expect(guide).toContain('Jake Schincariol')
  })
  it('lists the guide as a pack file', () => {
    expect(pack.files.map((f) => f.path)).toContain('guide.md')
  })
})
