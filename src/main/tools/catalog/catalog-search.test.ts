import { describe, expect, it } from 'vitest'
import { FIND_LIMIT_DEFAULT, FIND_LIMIT_MAX } from '@shared/tools/platform'
import { fixtureCatalog } from './catalog-fixture'

const names = (cards: { name: string }[]) => cards.map((c) => c.name)

describe('spec 048 catalog search', () => {
  it('AC-11 ranks by name, keywords, summary and examples', async () => {
    const { catalog } = fixtureCatalog()
    expect(names(await catalog.find('youtube thumbnail', { loaded: [] }))[0]).toBe('image_write')
    expect(names(await catalog.find('animated explainer', { loaded: [] }))[0]).toBe('video_create')
    expect(names(await catalog.find('narrate my script', { loaded: [] }))[0]).toBe(
      'audio_make_voiceover',
    )
  })

  it('AC-11 never returns core tools or tombstones', async () => {
    const { catalog } = fixtureCatalog()
    expect(names(await catalog.find('ask the user questions', { loaded: [] }))).not.toContain(
      'studio_ask_questions',
    )
    expect(names(await catalog.find('video render', { loaded: [] }))).not.toContain('video_render')
  })

  it('AC-11 ranks deprecated tools after every non-deprecated hit', async () => {
    const { catalog } = fixtureCatalog()
    const hits = names(await catalog.find('render a draft preview', { loaded: [] }))
    expect(hits.indexOf('video_render_draft')).toBeLessThan(hits.indexOf('video_render_old'))
  })

  it('AC-11 marks loaded tools, honours limit and the pack filter', async () => {
    const { catalog } = fixtureCatalog()
    const cards = await catalog.find('video', { loaded: ['video_create'] })
    expect(cards.find((c) => c.name === 'video_create')?.loaded).toBe(true)
    expect(cards.length).toBeLessThanOrEqual(FIND_LIMIT_DEFAULT)
    expect(await catalog.find('video render draft', { loaded: [], limit: 1 })).toHaveLength(1)
    expect((await catalog.find('render', { loaded: [], limit: 99 })).length).toBeLessThanOrEqual(
      FIND_LIMIT_MAX,
    )
    const inPack = await catalog.find('make', { loaded: [], pack: 'image-design' })
    expect(inPack.every((c) => c.pack === 'image-design')).toBe(true)
  })

  it('AC-12 returns unavailable tools with what is missing and the fix', async () => {
    const { catalog } = fixtureCatalog(['speech'])
    const card = (await catalog.find('voiceover', { loaded: [] })).find(
      (c) => c.name === 'audio_make_voiceover',
    )
    expect(card?.availability).toEqual({
      state: 'missing',
      missing: [{ kind: 'module', id: 'speech' }],
      fix: 'Install speech.',
    })
  })

  it('AC-11 an empty or unmatched query returns no cards', async () => {
    const { catalog } = fixtureCatalog()
    expect(await catalog.find('zzqx', { loaded: [] })).toEqual([])
  })
})
