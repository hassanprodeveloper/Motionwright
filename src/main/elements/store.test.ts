import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Element } from '@shared/elements'
import { createTrash } from '../assets/trash/store'
import { exists, makeKit, readJson } from '../assets/test-kit'
import type { Kit } from '../assets/test-kit'
import { createElementStore } from './store'

let kit: Kit
beforeEach(async () => {
  kit = await makeKit()
})
afterEach(() => kit.cleanup())

const setup = () => {
  const trash = createTrash(kit)
  return { trash, store: createElementStore({ ...kit, trash }) }
}

describe('AC-17 adding an element copies the file into the library', () => {
  it('writes library/<kind>/<id>/<file> and element.json; the source stays', async () => {
    const { store } = setup()
    const from = await kit.source('brand logo.svg', '<svg/>')
    const el = await store.add({ kind: 'logo', name: 'Brand logo', from, source: 'upload' })
    expect(el.file).toBe(`library/logo/${el.id}/brand logo.svg`)
    expect(el).toMatchObject({ kind: 'logo', name: 'Brand logo', source: 'upload', tags: [] })
    const dir = join(kit.dataDir, 'library', 'logo', el.id)
    expect(Element.parse(await readJson(join(dir, 'element.json')))).toEqual(el)
    expect(await readFile(store.absolutePath(el), 'utf8')).toBe('<svg/>')
    expect(await exists(from)).toBe(true)
    expect(await store.bytes(el)).toBe(6)
  })
})

describe('AC-19 list by kind, newest first', () => {
  it('filters by kind and orders by createdAt descending', async () => {
    const { store } = setup()
    const a = await store.add({
      kind: 'image',
      name: 'A',
      from: await kit.source('a.png'),
      source: 'upload',
    })
    kit.tick(1000)
    const b = await store.add({
      kind: 'image',
      name: 'B',
      from: await kit.source('b.png'),
      source: 'upload',
    })
    kit.tick(1000)
    await store.add({ kind: 'font', name: 'F', from: await kit.source('f.ttf'), source: 'upload' })
    expect((await store.list('image')).map((e) => e.id)).toEqual([b.id, a.id])
    expect(await store.list()).toHaveLength(3)
    expect(await store.get(a.id)).toEqual(a)
    expect(await store.get('nope')).toBeUndefined()
  })
})

describe('AC-21 rename and tags', () => {
  it('rename trims and refuses empty or over 60 characters', async () => {
    const { store } = setup()
    const el = await store.add({
      kind: 'image',
      name: 'A',
      from: await kit.source('a.png'),
      source: 'upload',
    })
    expect((await store.rename(el.id, '  Hero shot ')).name).toBe('Hero shot')
    await expect(store.rename(el.id, ' ')).rejects.toThrow(/name is empty/i)
    await expect(store.rename(el.id, 'x'.repeat(61))).rejects.toThrow(/60 characters/i)
  })

  it('setTags trims, drops empties and duplicates, keeps at most 10', async () => {
    const { store } = setup()
    const el = await store.add({
      kind: 'image',
      name: 'A',
      from: await kit.source('a.png'),
      source: 'upload',
    })
    const tags = [
      ' hero ',
      'Hero',
      '',
      'blue',
      ...Array.from({ length: 12 }, (_, i) => `t${String(i)}`),
    ]
    const next = await store.setTags(el.id, tags)
    expect(next.tags.slice(0, 2)).toEqual(['hero', 'blue'])
    expect(next.tags).toHaveLength(10)
  })
})

describe('AC-23 deleting an element moves it to the trash; restore brings it back', () => {
  it('removes it from the list and returns it on restore', async () => {
    const { store, trash } = setup()
    const el = await store.add({
      kind: 'music',
      name: 'Bed',
      from: await kit.source('bed.mp3'),
      source: 'upload',
    })
    const trashId = await store.remove(el.id)
    expect(await store.list()).toEqual([])
    expect((await trash.list()).map((i) => [i.kind, i.name])).toEqual([['element', 'Bed']])
    await trash.restore(trashId)
    expect(await store.get(el.id)).toEqual(el)
  })
})
