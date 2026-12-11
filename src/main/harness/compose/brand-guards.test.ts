import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readCapped, sessionExists } from './brand-guards'

describe('brand guards (review)', () => {
  it('reads a small file and refuses a big one or a folder before reading', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-guard-'))
    const file = join(dir, 'a.ttf')
    await writeFile(file, Buffer.alloc(10))
    expect((await readCapped(file, 10)).byteLength).toBe(10)
    await expect(readCapped(file, 9)).rejects.toThrow(/too big/)
    await expect(readCapped(dir, 100)).rejects.toThrow(/not a file/)
  })
  it('knows whether a session exists', async () => {
    const store = { get: async (id: string) => (id === 'a' ? {} : undefined) }
    expect(await sessionExists(store, 'a')).toBe(true)
    expect(await sessionExists(store, '../x')).toBe(false)
  })
})
