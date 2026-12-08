import { describe, expect, it, vi } from 'vitest'
import type { GalleryService } from '../../gallery/service'
import { galleryHandlers } from './gallery'

const ID = '3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10'
const item = {
  id: ID,
  title: 'T',
  kind: 'video' as const,
  destination: 'ad' as const,
  createdAt: 'now',
  currentVersionId: null,
  stage: null,
  versionCount: 0,
  dependents: [],
}

describe('gallery handlers', () => {
  it('delegates every channel to the service', async () => {
    const service: GalleryService = {
      list: vi.fn(async () => [item]),
      rename: vi.fn(async () => item),
      export: vi.fn(async () => ({ saved: true })),
      delete: vi.fn(async () => ({ trashId: `${ID}-x` })),
      restore: vi.fn(async () => item),
    }
    const h = galleryHandlers(service)
    expect(await h['gallery:list']({})).toEqual([item])
    await h['gallery:rename']({ id: ID, title: 'N' })
    expect(service.rename).toHaveBeenCalledWith(ID, 'N')
    await h['gallery:export']({ id: ID, versionId: 'v1' })
    expect(service.export).toHaveBeenCalledWith(ID, 'v1')
    expect(await h['gallery:delete']({ id: ID })).toEqual({ trashId: `${ID}-x` })
    await h['gallery:restore']({ trashId: `${ID}-x` })
    expect(service.restore).toHaveBeenCalledWith(`${ID}-x`)
  })
})
