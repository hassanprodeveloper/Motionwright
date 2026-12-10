import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { addFontFile, MAX_FONT_FILES } from './font-add'
import { createBrandSessionStore } from './store'
import type { BrandSessionStore } from './store'

const INTER = readFileSync(new URL('./fixtures/inter-var.woff2', import.meta.url))
let base: string
let store: BrandSessionStore
let id: string
beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), 'mw-fa-'))
  store = createBrandSessionStore({ root: join(base, 's'), trashRoot: join(base, 't') })
  id = (await store.create({ kitId: null })).id
})
afterEach(() => rm(base, { recursive: true, force: true }))

describe('adding a font to a brand session', () => {
  it('stores the file as a font candidate with its family and category', async () => {
    const c = await addFontFile({ store }, id, 'Inter.woff2', INTER)
    expect(c).toMatchObject({
      kind: 'font',
      font: { family: 'Inter', category: 'unknown', variable: true },
    })
    expect(c.file.endsWith('.woff2')).toBe(true)
    const path = await store.candidatePath(id, c.id)
    expect((await readFile(path ?? '')).equals(INTER)).toBe(true)
  })
  it('does not change the draft: the user is asked heading, body or both first', async () => {
    await addFontFile({ store }, id, 'Inter.woff2', INTER)
    expect(await store.readDraft(id)).toMatchObject({ fonts: {} })
  })
  it('refuses a file that is not a font, by its bytes and not its name', async () => {
    await expect(
      addFontFile({ store }, id, 'a.ttf', Buffer.from('hello world, no font')),
    ).rejects.toThrow('This is not a font file. Use a ttf, otf or woff2 font.')
    expect(await store.candidates(id)).toEqual([])
  })
  it('refuses a font file over 5 MB and a woff', async () => {
    await expect(
      addFontFile({ store }, id, 'big.woff2', Buffer.alloc(5 * 1024 * 1024 + 1)),
    ).rejects.toThrow('5 MB')
    await expect(
      addFontFile({ store }, id, 'a.woff', Buffer.concat([Buffer.from('wOFF'), Buffer.alloc(40)])),
    ).rejects.toThrow('not a font file')
  })
  it('stops at a handful of fonts per draft', async () => {
    for (let i = 0; i < MAX_FONT_FILES; i++) await addFontFile({ store }, id, 'Inter.woff2', INTER)
    await expect(addFontFile({ store }, id, 'Inter.woff2', INTER)).rejects.toThrow('fonts')
  })
})
