import { readFile, readdir, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { VersionStore } from './store'
import { id, makeKit, settings } from './test-kit'

let root: string
let store: VersionStore
let rendered: (name: string, text: string) => Promise<string>

beforeEach(async () => {
  ;({ root, store, rendered } = await makeKit('mw-adopt-'))
})

describe('adoptCurrent', () => {
  it('makes the working composition and brief those of the current version after versions came back', async () => {
    await store.saveDraft({
      generationId: id,
      rendered: await rendered('a.mp4', 'D'),
      settings,
      brief: 'one',
    })
    await store.saveFinal({ generationId: id, rendered: await rendered('o.mp4', 'F') })
    await writeFile(join(store.compositionDir(id), 'index.html'), '<p>v2</p>')
    await store.saveDraft({
      generationId: id,
      rendered: await rendered('b.mp4', 'D2'),
      settings,
      brief: 'two',
    })
    await writeFile(join(root, id, 'settings.json'), JSON.stringify(settings))
    await store.rollback({ generationId: id, to: 'v1' })
    expect(await readFile(join(store.compositionDir(id), 'index.html'), 'utf8')).toBe('<p>v1</p>')

    const [stamp] = await readdir(join(root, id, '.trash'))
    await rename(join(root, id, '.trash', stamp ?? '', 'v2'), join(root, id, 'versions', 'v2'))
    await store.adoptCurrent(id)

    expect((await store.current(id))?.id).toBe('v2')
    expect(await readFile(join(store.compositionDir(id), 'index.html'), 'utf8')).toBe('<p>v2</p>')
    expect(await readFile(join(root, id, 'brief.md'), 'utf8')).toBe('two')
  })

  it('does nothing when there are no versions', async () => {
    await expect(store.adoptCurrent(id)).resolves.toBeUndefined()
  })
})
