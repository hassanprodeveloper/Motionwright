import { describe, expect, it } from 'vitest'
import { MAX_PLATFORM_GUIDE_CHARS } from '@shared/platform'
import { loadPlatformPacks } from './load'

const pack = (id: string, extra: Record<string, unknown> = {}): string =>
  JSON.stringify({
    id,
    name: `Name ${id}`,
    destinations: ['youtube-video'],
    licence: 'MIT',
    source: { repo: 'https://example.test/r', commit: 'a'.repeat(40) },
    files: [{ path: 'guide.md', origin: 'a/b.md', licence: 'MIT' }],
    ...extra,
  })
const fact = {
  id: 'f',
  text: 't',
  url: 'https://example.test/p',
  page: 'P',
  fetched: '2026-12-09',
}
const files = (id: string, over: Record<string, string> = {}): Record<string, string> => ({
  [`/r/platforms/${id}/pack.json`]: pack(id),
  [`/r/platforms/${id}/guide.md`]: 'Guide text.',
  [`/r/platforms/${id}/facts.json`]: JSON.stringify([fact]),
  ...over,
})

describe('loadPlatformPacks', () => {
  it('loads a valid pack with its guide and facts', () => {
    const [p] = loadPlatformPacks(files('youtube'), () => {})
    expect(p?.pack.id).toBe('youtube')
    expect(p?.guide).toBe('Guide text.')
    expect(p?.facts).toHaveLength(1)
  })

  it('caps the guide', () => {
    const big = 'x'.repeat(MAX_PLATFORM_GUIDE_CHARS + 500)
    const [p] = loadPlatformPacks(
      files('youtube', { '/r/platforms/youtube/guide.md': big }),
      () => {},
    )
    expect(p?.guide).toHaveLength(MAX_PLATFORM_GUIDE_CHARS)
  })

  it.each([
    ['bad json', { '/r/platforms/bad/pack.json': '{nope' }],
    ['no licence', { '/r/platforms/bad/pack.json': pack('bad', { licence: '' }) }],
    [
      'no commit',
      { '/r/platforms/bad/pack.json': pack('bad', { source: { repo: 'https://example.test/r' } }) },
    ],
    ['id differs from folder', { '/r/platforms/bad/pack.json': pack('other') }],
    ['bad facts', { '/r/platforms/bad/facts.json': '[{"id":"x"}]' }],
    ['missing guide', { '/r/platforms/bad/guide.md': '  ' }],
  ])('skips a pack with %s, logs it and keeps the good one', (_name, over) => {
    const logs: string[] = []
    const all = loadPlatformPacks({ ...files('youtube'), ...files('bad', over) }, (m) =>
      logs.push(m),
    )
    expect(all.map((p) => p.pack.id)).toEqual(['youtube'])
    expect(logs).toHaveLength(1)
    expect(logs[0]).toContain('"bad"')
  })
})
