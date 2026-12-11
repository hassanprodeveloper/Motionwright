import { describe, expect, it } from 'vitest'
import type { Catalog } from '../../harness/ports'
import { TOMBSTONE, fixtureCatalog } from './catalog-fixture'
import type { ToolCatalog } from './index'

describe('spec 048 catalog metadata', () => {
  it('AC-10 the catalog satisfies the kernel Catalog port', () => {
    const asPort = (c: ToolCatalog): Catalog => c
    expect(typeof asPort).toBe('function')
    expect(() => fixtureCatalog()).not.toThrow()
  })

  it('AC-10 manifests() and core() are sorted by name; core() holds only core tools', () => {
    const { catalog } = fixtureCatalog()
    const all = catalog.manifests().map((m) => m.name)
    expect(all).toEqual([...all].sort())
    expect(all).toContain('video_render_old')
    expect(catalog.core().map((m) => m.name)).toEqual(['studio_ask_questions'])
    expect(catalog.get('video_create')?.pack).toBe('video')
  })

  it('AC-13 availability joins pack and tool requirements; unknown names throw', async () => {
    const { catalog } = fixtureCatalog(['speech'])
    expect(await catalog.availability('video_create')).toEqual({ state: 'ready' })
    expect((await catalog.availability('audio_make_voiceover')).state).toBe('missing')
    await expect(catalog.availability('nope_tool')).rejects.toThrow(/nope_tool/)
  })

  it('AC-14 tombstone() answers for removed names only', () => {
    const { catalog } = fixtureCatalog()
    expect(catalog.tombstone('video_render')).toEqual(TOMBSTONE)
    expect(catalog.tombstone('video_create')).toBeUndefined()
  })

  it('AC-15 packLines(): one stable line per pack, sorted by id, independent of availability', () => {
    const a = fixtureCatalog([]).catalog.packLines()
    const b = fixtureCatalog(['speech']).catalog.packLines()
    expect(a).toEqual(b)
    expect(a).toHaveLength(4)
    expect(a[0]).toMatch(/^audio: /)
    expect(a.some((l) => l.startsWith('tools'))).toBe(false)
  })

  it('AC-16 skillFor returns the pack skill or undefined', () => {
    const { catalog } = fixtureCatalog()
    expect(catalog.skillFor('video')).toBe('VIDEO SKILL')
    expect(catalog.skillFor('nope')).toBeUndefined()
  })
})
