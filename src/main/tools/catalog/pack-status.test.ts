import { describe, expect, it } from 'vitest'
import { PackStatus } from '@shared/tools/pack-status'
import { fixtureCatalog } from './catalog-fixture'
import { listPackStatus } from './pack-status'

describe('spec 048 pack status for Settings/Setup', () => {
  it('AC-18 lists packs sorted by id with tools sorted by name and their availability', async () => {
    const { registry, catalog } = fixtureCatalog(['speech'])
    const list = await listPackStatus(registry, catalog)
    expect(list.map((p) => PackStatus.parse(p).id)).toEqual([
      'audio',
      'image-design',
      'studio',
      'video',
    ])
    const audio = list[0]
    expect(audio?.availability.state).toBe('missing')
    expect(audio?.tools[0]?.availability.state).toBe('missing')
    const video = list[3]
    expect(video?.availability).toEqual({ state: 'ready' })
    expect(video?.tools.map((t) => t.name)).toEqual([
      'video_create',
      'video_render_draft',
      'video_render_old',
    ])
    expect(video?.tools.find((t) => t.name === 'video_render_old')?.deprecated).toBe(true)
  })
})
