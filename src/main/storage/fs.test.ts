import { mkdir, mkdtemp, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { realFs } from './fs'
import { dirSize } from './usage'

describe('realFs', () => {
  it('sizes a real folder without following a symlink', async () => {
    const root = await mkdtemp(join(tmpdir(), 'mw-storage-fs-'))
    await mkdir(join(root, 'a', 'b'), { recursive: true })
    await writeFile(join(root, 'a', 'one.bin'), Buffer.alloc(100))
    await writeFile(join(root, 'a', 'b', 'two.bin'), Buffer.alloc(23))
    await symlink(root, join(root, 'a', 'loop'))
    expect(await dirSize(realFs, root)).toEqual({ bytes: 123, unreadable: 0 })
  })

  it('treats a missing folder as empty', async () => {
    const root = await mkdtemp(join(tmpdir(), 'mw-storage-fs-'))
    expect(await dirSize(realFs, join(root, 'none'))).toEqual({ bytes: 0, unreadable: 0 })
  })
})
