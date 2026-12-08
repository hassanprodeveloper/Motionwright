import { describe, expect, it } from 'vitest'
import { MAX_GUIDE_CHARS } from '@shared/style'
import { loadStyles } from './styles'
import { listStyles, styleGuide } from './index'

const pack = (id: string, extra: Record<string, unknown> = {}): string =>
  JSON.stringify({
    id,
    name: `Name ${id}`,
    description: 'One line.',
    swatch: ['#112233', '#445566', '#778899'],
    licence: 'Original',
    source: 'Written for Motionwright',
    ...extra,
  })
const files = (id: string, guide = 'Guidance.'): Record<string, string> => ({
  [`/r/styles/${id}/pack.json`]: pack(id),
  [`/r/styles/${id}/guide.md`]: guide,
})

describe('loadStyles', () => {
  it('loads a pack with its guide, sorted by name', () => {
    const styles = loadStyles({ ...files('b-one'), ...files('a-two') }, () => undefined)
    expect(styles.map((s) => s.pack.id)).toEqual(['a-two', 'b-one'])
    expect(styles[0]?.guide).toBe('Guidance.')
  })
  it('skips an invalid pack and logs why, keeping the others', () => {
    const logged: string[] = []
    const styles = loadStyles(
      {
        ...files('good'),
        '/r/styles/bad/pack.json': pack('bad', { swatch: ['x'] }),
        '/r/styles/bad/guide.md': 'g',
      },
      (m) => logged.push(m),
    )
    expect(styles.map((s) => s.pack.id)).toEqual(['good'])
    expect(logged.join()).toMatch(/bad/)
  })
  it('skips a pack with no guide, with broken JSON, or whose id differs from its folder', () => {
    const logged: string[] = []
    const styles = loadStyles(
      {
        '/r/styles/noguide/pack.json': pack('noguide'),
        '/r/styles/broken/pack.json': '{',
        '/r/styles/broken/guide.md': 'g',
        ...{ '/r/styles/folder/pack.json': pack('other'), '/r/styles/folder/guide.md': 'g' },
      },
      (m) => logged.push(m),
    )
    expect(styles).toEqual([])
    expect(logged).toHaveLength(3)
  })
  it('caps a guide at the limit', () => {
    const [style] = loadStyles(files('long', 'x'.repeat(MAX_GUIDE_CHARS + 500)), () => undefined)
    expect(style?.guide).toHaveLength(MAX_GUIDE_CHARS)
  })
})

describe('shipped packs', () => {
  it('include Clean motion and Stickman, each with a guide inside the cap', () => {
    const ids = listStyles().map((s) => s.id)
    expect(ids).toEqual(expect.arrayContaining(['clean-motion', 'stickman']))
    for (const id of ids) {
      const guide = styleGuide(id)
      expect(guide?.length).toBeGreaterThan(200)
      expect(guide?.length).toBeLessThanOrEqual(MAX_GUIDE_CHARS)
    }
  })
  it('returns no guide for an unknown id', () => {
    expect(styleGuide('nope')).toBeUndefined()
  })
})
