import { mkdir, readdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import extract from 'extract-zip'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { ExportProgress } from '@shared/assets/storage'
import { createTrash } from '../trash/store'
import { SID, exists, makeKit } from '../test-kit'
import type { Kit } from '../test-kit'
import { createStorageService } from './service'

let kit: Kit
beforeEach(async () => {
  kit = await makeKit()
})
afterEach(() => kit.cleanup())

const root = () => join(kit.dataDir, '..')
const put = async (rel: string, text = 'x') => {
  const path = join(root(), rel)
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, text)
}

function setup(target?: string, busy = new Set<string>()) {
  const progress: ExportProgress[] = []
  let free = 1000
  const service = createStorageService({
    root: root(),
    now: kit.now,
    freeBytes: async () => free,
    trash: createTrash(kit),
    isBusy: (sid) => busy.has(sid),
    titles: async () => ({ sessionTitles: new Map(), outputs: new Map() }),
    dialog: async () => target,
    appVersion: '0.1.0',
    emit: (p) => progress.push(p),
  })
  return { service, progress, setFree: (n: number) => (free = n) }
}

describe('AC-35 usage is cached for a minute unless asked fresh', () => {
  it('returns the cached value until fresh or 60 s pass', async () => {
    const { service, setFree } = setup()
    expect((await service.usage()).freeBytes).toBe(1000)
    setFree(5)
    expect((await service.usage()).freeBytes).toBe(1000)
    expect((await service.usage(true)).freeBytes).toBe(5)
    setFree(7)
    kit.tick(61_000)
    expect((await service.usage()).freeBytes).toBe(7)
  })
})

describe('AC-36 export writes one zip of the data folder', () => {
  it('leaves out trash, render temp folders and modules, and reports progress', async () => {
    await put('settings.json', '{}')
    await put(`data/sessions/${SID}/session.json`, '{}')
    await put(`data/sessions/${SID}/.render/tmp.bin`)
    await put('data/trash/t1/content/f')
    await put('tools/ffmpeg/bin')
    const target = join(kit.srcDir, 'backup.zip')
    const { service, progress } = setup(target)
    expect(await service.export()).toEqual({ saved: true })
    expect(await exists(`${target}.partial`)).toBe(false)
    const out = join(kit.srcDir, 'unzipped')
    await extract(target, { dir: out })
    expect((await readdir(out)).sort()).toEqual(['data', 'settings.json'])
    expect(await readdir(join(out, 'data'))).toEqual(['sessions'])
    expect(await readdir(join(out, 'data', 'sessions', SID))).toEqual(['session.json'])
    expect(progress.at(0)?.stage).toBe('counting')
    expect(progress.at(-1)?.stage).toBe('done')
  })

  it('cancel in the dialog saves nothing', async () => {
    expect(await setup(undefined).service.export()).toEqual({ saved: false })
  })
})

describe('AC-33 the storage page sees the same trash', () => {
  it('trashEmpty frees bytes and the next usage is measured again', async () => {
    const { service } = setup()
    await put('data/library/image/e/i.png', 'xxxx')
    const trash = createTrash(kit)
    await trash.put(join(kit.dataDir, 'library', 'image', 'e'), { kind: 'element', title: 'I' })
    expect((await service.usage()).categories.trash).toBe(4)
    expect(await service.trashEmpty({})).toEqual({ bytes: 4 })
    expect((await service.usage()).categories.trash).toBe(0)
  })
})

describe('AC-33 restoring rolled-back versions waits while the session is busy', () => {
  it('refuses a versions item for a busy session, then restores it once idle', async () => {
    const v2 = join(kit.dataDir, 'sessions', SID, 'outputs', 'o1', 'v2')
    await put(`data/sessions/${SID}/outputs/o1/v2/a.png`)
    const id = await createTrash(kit).putMany([v2], { kind: 'versions', title: 'Thumb v2' })
    await expect(setup(undefined, new Set([SID])).service.trashRestore(id)).rejects.toThrow(
      /busy|working/i,
    )
    expect(await exists(v2)).toBe(false)
    await setup().service.trashRestore(id)
    expect(await exists(join(v2, 'a.png'))).toBe(true)
  })
})
