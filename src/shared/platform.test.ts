import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { Fact, Issue, PlatformPack } from './platform'

const facts = JSON.parse(
  readFileSync('resources/platforms/youtube/facts.json', 'utf8'),
) as unknown[]

describe('platform schemas', () => {
  it('the bundled facts are all valid, official and dated', () => {
    expect(facts).toHaveLength(6)
    for (const f of facts) {
      const fact = Fact.parse(f)
      expect(fact.url).toMatch(/^https:\/\/support\.google\.com\/youtube\/answer\/\d+$/)
      expect(fact.fetched).toBe('2026-12-09')
    }
  })
  it('rejects a fact without a source url or date', () => {
    expect(Fact.safeParse({ id: 'x', text: 'y' }).success).toBe(false)
  })
  it('requires a licence and a pinned commit on a pack', () => {
    const base = {
      id: 'youtube',
      name: 'YouTube',
      destinations: ['youtube-video'],
      licence: 'MIT',
      source: {
        repo: 'https://example.test/a/b',
        commit: 'a2feb2104981a375ffd4f87ee04f4f5344ac43c6',
      },
      files: [{ path: 'guide.md', origin: 'skills/x/SKILL.md', licence: 'MIT' }],
    }
    expect(PlatformPack.safeParse(base).success).toBe(true)
    expect(PlatformPack.safeParse({ ...base, licence: '' }).success).toBe(false)
    expect(
      PlatformPack.safeParse({ ...base, source: { repo: base.source.repo, commit: 'main' } })
        .success,
    ).toBe(false)
  })
  it('an issue carries its official source', () => {
    const i = { field: 'title', severity: 'error', message: 'm', source: 'https://x.test' }
    expect(Issue.safeParse(i).success).toBe(true)
    expect(Issue.safeParse({ ...i, source: undefined }).success).toBe(false)
  })
})
