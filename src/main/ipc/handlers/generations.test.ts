import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createGenerationStore } from '../../generations/store'
import { generationHandlers } from './generations'

const setup = async () =>
  generationHandlers(createGenerationStore(await mkdtemp(join(tmpdir(), 'mw-gh-'))))

describe('generation handlers', () => {
  it('creates with a default title from the destination and lists newest first', async () => {
    const h = await setup()
    const a = await h['generations:create']({ kind: 'video', destination: 'youtube-short' })
    expect(a.title).toBe('YouTube Short')
    const b = await h['generations:create']({
      kind: 'image',
      destination: 'instagram-post',
      title: 'Poster',
    })
    expect((await h['generations:list']()).map((g) => g.id)).toEqual([b.id, a.id])
    expect(await h['generations:get']({ id: a.id })).toMatchObject({ kind: 'video' })
  })
  it('rejects a destination that does not match the kind', async () => {
    const h = await setup()
    await expect(
      h['generations:create']({ kind: 'pdf', destination: 'youtube-video' }),
    ).rejects.toThrow()
  })
  it('returns null for an unknown id', async () => {
    const h = await setup()
    expect(await h['generations:get']({ id: '00000000-0000-4000-8000-000000000000' })).toBeNull()
  })
})
