import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { TRASH_DAYS } from '@shared/assets/storage'
import { exists, makeKit } from '../test-kit'
import type { Kit } from '../test-kit'
import { createTrash, registerSessionRestore } from './store'
import type { Trash } from '../../harness/ports'

let kit: Kit
beforeEach(async () => {
  kit = await makeKit()
})
afterEach(() => kit.cleanup())

const folderWithFile = async (rel: string, bytes = 'x'.repeat(10)): Promise<string> => {
  const dir = join(kit.dataDir, rel)
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, 'f.bin'), bytes)
  return dir
}

describe('AC-33 one trash for every delete', () => {
  it('put moves the folder out and lists it with kind, title, size and a 14 day expiry', async () => {
    const trash = createTrash(kit)
    const from = await folderWithFile('library/image/e1')
    const id = await trash.put(from, { kind: 'element', title: 'Logo' })
    expect(await exists(from)).toBe(false)
    const [item] = await trash.list()
    expect(item).toMatchObject({ id, kind: 'element', name: 'Logo', bytes: 10, restorable: true })
    expect(Date.parse(item?.expiresAt ?? '') - Date.parse(item?.deletedAt ?? '')).toBe(
      TRASH_DAYS * 86_400_000,
    )
  })

  it('an unknown kind is refused', async () => {
    const trash = createTrash(kit)
    await expect(
      trash.put(await folderWithFile('x'), { kind: 'brand', title: 'X' }),
    ).rejects.toThrow(/cannot go to the trash/i)
    expect(() => trash.onRestore('brand', async () => undefined)).toThrow(/cannot go to the trash/i)
  })

  it('restore puts the content back and runs the hook for its kind', async () => {
    const trash = createTrash(kit)
    const from = await folderWithFile('library/image/e1')
    const seen: string[][] = []
    trash.onRestore('element', async (restoredPath, meta) => {
      seen.push([restoredPath, ...meta.origins])
    })
    await trash.restore(await trash.put(from, { kind: 'element', title: 'Logo' }))
    expect(await exists(join(from, 'f.bin'))).toBe(true)
    expect(seen).toEqual([[from, 'library/image/e1']])
    expect(await trash.list()).toEqual([])
  })

  it('restore refuses with a plain reason when the origin exists again', async () => {
    const trash = createTrash(kit)
    const from = await folderWithFile('library/image/e1')
    const id = await trash.put(from, { kind: 'element', title: 'Logo' })
    await folderWithFile('library/image/e1')
    await expect(trash.restore(id)).rejects.toThrow(/already exists/i)
  })

  it('several version folders go in as one item and come back together', async () => {
    const trash = createTrash(kit)
    const v2 = await folderWithFile('sessions/s/outputs/o/v2')
    const v3 = await folderWithFile('sessions/s/outputs/o/v3')
    const id = await trash.putMany([v2, v3], { kind: 'versions', title: 'Thumb v2–v3' })
    expect((await trash.list())[0]?.bytes).toBe(20)
    await trash.restore(id)
    expect((await Promise.all([v2, v3].map(exists))).every(Boolean)).toBe(true)
  })

  it('drop with dryRun measures only; empty deletes everything', async () => {
    const trash = createTrash(kit)
    await trash.put(await folderWithFile('a'), { kind: 'element', title: 'A' })
    await trash.put(await folderWithFile('b'), { kind: 'element', title: 'B' })
    expect(await trash.drop({ dryRun: true })).toEqual({ bytes: 20 })
    expect(await trash.list()).toHaveLength(2)
    await trash.empty()
    expect(await trash.list()).toEqual([])
  })

  it('sweep deletes only items older than 14 days', async () => {
    const trash = createTrash(kit)
    await trash.put(await folderWithFile('a'), { kind: 'element', title: 'Old' })
    kit.tick(TRASH_DAYS * 86_400_000 - 1000)
    await trash.put(await folderWithFile('b'), { kind: 'element', title: 'New' })
    kit.tick(2000)
    expect(await trash.sweep()).toEqual({ count: 1, bytes: 10 })
    expect((await trash.list()).map((i) => i.name)).toEqual(['New'])
  })
})

describe('AC-33 sessions: W4 trashes them, W7 restores them', () => {
  it('a restored session folder is back and the sidebar is told', async () => {
    const trash = createTrash(kit)
    const port: Trash = trash
    let pushes = 0
    registerSessionRestore(trash, () => {
      pushes += 1
    })
    const dir = await folderWithFile('sessions/11111111-1111-4111-8111-111111111111')
    const id = await port.put(dir, { kind: 'session', title: 'Channel refresh' })
    expect(await exists(dir)).toBe(false)
    await port.restore(id)
    expect(await exists(join(dir, 'f.bin'))).toBe(true)
    expect(pushes).toBe(1)
  })
})
