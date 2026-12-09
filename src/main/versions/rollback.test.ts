import { readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { VersionStore } from './store'
import { id, makeKit, settings } from './test-kit'

let root: string
let store: VersionStore
let rendered: (name: string, text: string) => Promise<string>

beforeEach(async () => {
  ;({ root, store, rendered } = await makeKit('mw-rollback-'))
})

describe('roll back', () => {
  const edit = async (html: string, brief: string, request: string): Promise<void> => {
    await writeFile(join(store.compositionDir(id), 'index.html'), html)
    await store.saveDraft({
      generationId: id,
      rendered: await rendered(`${request}.mp4`, request),
      settings: { ...settings, description: `after ${request}` },
      brief,
      request,
    })
  }
  const approve = async (): Promise<void> => {
    await store.saveFinal({ generationId: id, rendered: await rendered('f.mp4', 'F') })
  }
  beforeEach(async () => {
    await writeFile(join(root, id, 'settings.json'), JSON.stringify(settings))
    await store.saveDraft({
      generationId: id,
      rendered: await rendered('a.mp4', 'D'),
      settings,
      brief: 'b1',
    })
    await approve()
    await edit('<p>v2</p>', 'b2', 'two')
    await approve()
    await edit('<p>v3</p>', 'b3', 'three')
  })

  it('moves newer versions into the trash, outside versions/, and returns their ids', async () => {
    const removed = await store.rollback({ generationId: id, to: 'v1' })
    expect(removed).toEqual(['v3', 'v2'])
    expect(await readdir(join(root, id, 'versions'))).toEqual(['v1'])
    const stamps = await readdir(join(root, id, '.trash'))
    expect(stamps).toHaveLength(1)
    expect((await readdir(join(root, id, '.trash', stamps[0] ?? ''))).sort()).toEqual(['v2', 'v3'])
    expect((await store.current(id))?.id).toBe('v1')
  })

  it('restores composition, brief and editable settings but never kind or destination', async () => {
    await writeFile(
      join(root, id, 'settings.json'),
      JSON.stringify({ ...settings, description: 'latest', style: 'x' }),
    )
    await store.rollback({ generationId: id, to: 'v1' })
    expect(await readFile(join(store.compositionDir(id), 'index.html'), 'utf8')).toBe('<p>v1</p>')
    expect(await readFile(join(root, id, 'brief.md'), 'utf8')).toBe('b1')
    const restored = JSON.parse(await readFile(join(root, id, 'settings.json'), 'utf8'))
    expect(restored).toMatchObject({ kind: 'video', destination: 'youtube-video', description: '' })
  })

  it('numbers the next edit after the highest remaining version without colliding with the trash', async () => {
    await store.rollback({ generationId: id, to: 'v1' })
    const next = await store.saveDraft({
      generationId: id,
      rendered: await rendered('n.mp4', 'N'),
      settings,
      brief: '',
    })
    expect(next.id).toBe('v2')
    const stamp = (await readdir(join(root, id, '.trash')))[0] ?? ''
    expect(await readFile(join(root, id, '.trash', stamp, 'v2', 'draft.mp4'), 'utf8')).toBe('two')
  })

  it('refuses the current version and unknown versions', async () => {
    await expect(store.rollback({ generationId: id, to: 'v3' })).rejects.toThrow(/current/i)
    await expect(store.rollback({ generationId: id, to: 'v9' })).rejects.toThrow(/exist/i)
  })
})
