import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { exists, makeKit } from '../test-kit'
import type { Kit } from '../test-kit'
import { createTrash } from './store'

let kit: Kit
beforeEach(async () => {
  kit = await makeKit()
})
afterEach(() => kit.cleanup())

const folderWithFile = async (rel: string): Promise<string> => {
  const dir = join(kit.dataDir, rel)
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, 'f.bin'), 'x'.repeat(10))
  return dir
}

describe('AC-33 restore hooks and single drops', () => {
  it('restore succeeds even when the hook throws', async () => {
    const trash = createTrash(kit)
    const from = await folderWithFile('library/image/e1')
    trash.onRestore('element', async () => {
      throw new Error('hook broke')
    })
    await trash.restore(await trash.put(from, { kind: 'element', title: 'Logo' }))
    expect(await exists(join(from, 'f.bin'))).toBe(true)
    expect(await trash.list()).toEqual([])
  })

  it('a second onRestore for a kind replaces the first', async () => {
    const trash = createTrash(kit)
    const calls: string[] = []
    trash.onRestore('element', async () => void calls.push('first'))
    trash.onRestore('element', async () => void calls.push('second'))
    await trash.restore(await trash.put(await folderWithFile('e'), { kind: 'element', title: 'E' }))
    expect(calls).toEqual(['second'])
  })

  it('drop with a trashId deletes only that item', async () => {
    const trash = createTrash(kit)
    const a = await trash.put(await folderWithFile('a'), { kind: 'element', title: 'A' })
    await trash.put(await folderWithFile('b'), { kind: 'element', title: 'B' })
    expect(await trash.drop({ trashId: a })).toEqual({ bytes: 10 })
    expect((await trash.list()).map((i) => i.name)).toEqual(['B'])
  })

  it('a brand kit file goes in with kind brand-kit and comes back through its hook', async () => {
    const trash = createTrash(kit)
    const kit1 = join(kit.dataDir, 'kits', 'k1.json')
    await mkdir(join(kit.dataDir, 'kits'), { recursive: true })
    await writeFile(kit1, '{}')
    const seen: string[] = []
    trash.onRestore('brand-kit', async (restoredPath) => void seen.push(restoredPath))
    await trash.restore(await trash.put(kit1, { kind: 'brand-kit', title: 'Acme' }))
    expect([await exists(kit1), seen]).toEqual([true, [kit1]])
  })
})
