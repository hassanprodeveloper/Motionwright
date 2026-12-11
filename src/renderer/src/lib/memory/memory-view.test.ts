import { describe, expect, it } from 'vitest'
import type { Memory } from '@shared/memory'
import { groupByKind, preview, searchMemories } from './memory-view'

const mem = (title: string, kind: Memory['kind'], body = 'body'): Memory => ({
  id: crypto.randomUUID(),
  title,
  kind,
  body,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
})

describe('memory page view (spec 055 AC-10)', () => {
  const all = [
    mem('Calm pacing', 'preference', 'Likes slow edits'),
    mem('No red', 'correction', 'Never use red in thumbnails'),
    mem('Channel', 'about-you', 'Finance explainers'),
    mem('Subscribers', 'fact', '120k'),
    mem('British voice', 'preference'),
  ]

  it('groups by kind in a fixed order and skips empty kinds', () => {
    expect(groupByKind(all).map((g) => [g.label, g.items.length])).toEqual([
      ['About you', 1],
      ['Preferences', 2],
      ['Corrections', 1],
      ['Facts', 1],
    ])
    expect(groupByKind([mem('x', 'fact')]).map((g) => g.kind)).toEqual(['fact'])
  })

  it('searches title and body ignoring case; blank search keeps everything', () => {
    expect(searchMemories(all, 'RED').map((m) => m.title)).toEqual(['No red'])
    expect(searchMemories(all, 'slow').map((m) => m.title)).toEqual(['Calm pacing'])
    expect(searchMemories(all, '  ')).toHaveLength(5)
    expect(searchMemories(all, 'zzz')).toEqual([])
  })

  it('previews the first non-empty line, shortened', () => {
    expect(preview('\n\nfirst\nsecond')).toBe('first')
    expect(preview('x'.repeat(200), 10)).toBe(`${'x'.repeat(9)}…`)
  })
})
