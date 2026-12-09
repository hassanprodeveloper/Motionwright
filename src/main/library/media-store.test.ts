import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { fakeImages } from '../attachments/fake-images'
import { gif, png } from '../attachments/fixtures'
import { createMediaStore } from './media-store'

let base: string
const make = () =>
  createMediaStore({
    root: join(base, 'lib'),
    trashRoot: join(base, 'trash'),
    images: fakeImages(),
  })
beforeEach(async () => (base = await mkdtemp(join(tmpdir(), 'mw-media-'))))
afterEach(() => rm(base, { recursive: true, force: true }))

describe('media store', () => {
  it('adds an image with a thumbnail, a name from the file and its facts', async () => {
    const s = make()
    const r = await s.add('Hero Shot.png', png(30, 20))
    if (!r.ok) throw new Error(r.reason)
    expect(r.entry).toMatchObject({ name: 'Hero Shot', mime: 'image/png', width: 30, height: 20 })
    expect(r.entry.file).toBe('image.png')
    expect(r.entry.thumb).toBe('thumb.jpg')
    expect((await s.list()).map((e) => e.id)).toEqual([r.entry.id])
    expect((await s.read(r.entry.id))?.data).toEqual(png(30, 20))
  })
  it('refuses what is not an image, with a reason', async () => {
    const r = await make().add('notes.txt', Buffer.from('hello'))
    expect(r).toMatchObject({ ok: false, name: 'notes.txt' })
  })
  it('renames within 1 to 60 characters', async () => {
    const s = make()
    const r = await s.add('a.gif', gif(4, 4))
    if (!r.ok) throw new Error(r.reason)
    expect((await s.rename(r.entry.id, ' New ')).name).toBe('New')
    await expect(s.rename(r.entry.id, '')).rejects.toThrow()
    await expect(s.rename('3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10', 'x')).rejects.toThrow(
      /not in the library/,
    )
  })
  it('moves a deleted image to the trash and restores it', async () => {
    const s = make()
    const r = await s.add('a.png', png(2, 2))
    if (!r.ok) throw new Error(r.reason)
    await s.remove(r.entry.id)
    expect(await s.list()).toEqual([])
    const [folder] = await readdir(join(base, 'trash'))
    expect(folder).toMatch(new RegExp(`^library-media-${r.entry.id}-\\d+$`))
    expect(
      JSON.parse(await readFile(join(base, 'trash', folder ?? '', 'entry.json'), 'utf8')).name,
    ).toBe('a')
    expect((await s.restore(folder ?? '')).id).toBe(r.entry.id)
    expect(await s.list()).toHaveLength(1)
    expect(await readdir(join(base, 'lib', 'media', r.entry.id))).not.toContain('entry.json')
  })
  it('refuses to restore a foreign folder name', async () => {
    await expect(make().restore('../x')).rejects.toThrow(/not a trashed/)
  })
  it('keeps a corrupt index aside and starts empty', async () => {
    const s = make()
    await s.add('a.png', png(2, 2))
    await writeFile(join(base, 'lib', 'media', 'index.json'), '{nope')
    expect(await s.list()).toEqual([])
    expect(
      (await readdir(join(base, 'lib', 'media'))).some((n) => n.startsWith('index.corrupt-')),
    ).toBe(true)
  })
})
