import { execFile } from 'node:child_process'
import { chmod, mkdir, mkdtemp, readdir, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { beforeEach, describe, expect, it } from 'vitest'
import type { ExportProgress } from '@shared/storage'
import { createExporter } from './export'
import { realFs } from './fs'

const posix = process.platform === 'win32' ? describe.skip : describe
const run = promisify(execFile)
let user: string
let out: string
let events: ExportProgress[]

const put = async (path: string, size: number | string): Promise<void> => {
  await mkdir(join(user, path, '..'), { recursive: true })
  await writeFile(join(user, path), typeof size === 'number' ? Buffer.alloc(size, 7) : size)
}

beforeEach(async () => {
  events = []
  user = await mkdtemp(join(tmpdir(), 'mw-export-user-'))
  out = await mkdtemp(join(tmpdir(), 'mw-export-out-'))
  await put('data/generations/g1/generation.json', '{"title":"A"}')
  await put('data/generations/g1/versions/v1/output.mp4', 5000)
  await put('data/generations/g1/.trash/stamp/v2/output.mp4', 100)
  await put('data/generations/g1/.render/job/a.mp4', 100)
  await put('data/generations/g1/attachments/a1.png', 300)
  await put('data/generations/g1/attachments/a1.json', '{}')
  await put('data/libraries/media/e1/image.png', 300)
  await put('data/libraries/voices/index.json', '{"entries":[]}')
  await put('data/brand-kits/k1/kit.json', '{}')
  await put('data/trash/old/generation.json', '{}')
  await put('tools/ffmpeg/1/ffmpeg', 1000)
  await put('settings.json', '{"schemaVersion":1}')
})

const exporter = (target: string | undefined, over: { forceZip64?: boolean } = {}) =>
  createExporter({
    root: user,
    fs: realFs,
    dialog: async () => target,
    appVersion: '9.9.9',
    now: () => new Date('2026-12-10T00:00:00.000Z'),
    emit: (p) => events.push(p),
    ...over,
  })
const names = async (zip: string): Promise<string[]> =>
  (await run('unzip', ['-Z1', zip])).stdout.split('\n').filter(Boolean).sort()

posix('export', () => {
  it('writes one zip with the data folder and settings, without trash, temp files or modules', async () => {
    const target = join(out, 'backup.zip')
    expect(await exporter(target).run()).toEqual({ saved: true })
    expect(await names(target)).toEqual([
      'data/brand-kits/k1/kit.json',
      'data/generations/g1/attachments/a1.json',
      'data/generations/g1/attachments/a1.png',
      'data/generations/g1/generation.json',
      'data/generations/g1/versions/v1/output.mp4',
      'data/libraries/media/e1/image.png',
      'data/libraries/voices/index.json',
      'motionwright-export.json',
      'settings.json',
    ])
    await run('unzip', ['-tq', target])
    expect(await readdir(out)).toEqual(['backup.zip'])
  })

  it('records the app version, date and counts in a manifest', async () => {
    const target = join(out, 'm.zip')
    await exporter(target).run()
    const text = (await run('unzip', ['-p', target, 'motionwright-export.json'])).stdout
    expect(JSON.parse(text)).toEqual({
      app: 'Motionwright',
      appVersion: '9.9.9',
      exportedAt: '2026-12-10T00:00:00.000Z',
      generations: 1,
      files: 8,
    })
  })

  it('reports progress and ends with done', async () => {
    await exporter(join(out, 'p.zip')).run()
    expect(events[0]).toMatchObject({ stage: 'counting' })
    expect(events.some((e) => e.stage === 'writing' && e.doneFiles > 0)).toBe(true)
    expect(events.at(-1)).toEqual({ stage: 'done', doneFiles: 8, totalFiles: 8 })
  })

  it('writes ZIP64 entries when forced (the large-file path)', async () => {
    const target = join(out, 'big.zip')
    await exporter(target, { forceZip64: true }).run()
    await run('unzip', ['-tq', target])
    expect((await run('zipinfo', ['-v', target])).stdout).toMatch(/required to extract:\s+4\.5/)
  })

  it('does nothing when the user cancels the dialog', async () => {
    expect(await exporter(undefined).run()).toEqual({ saved: false })
    expect(events).toEqual([])
  })

  it('cancels its own run and removes the partial file', async () => {
    const target = join(out, 'own.zip')
    await put('data/generations/g1/versions/v1/big.mp4', 3_000_000)
    const holder: { cancel?: () => void } = {}
    const ex = createExporter({
      root: user,
      fs: realFs,
      dialog: async () => target,
      appVersion: '1',
      now: () => new Date(),
      emit: (p) => {
        events.push(p)
        if (p.stage === 'writing') holder.cancel?.()
      },
    })
    holder.cancel = ex.cancel
    expect(await ex.run()).toEqual({ saved: false })
    expect(events.at(-1)?.stage).toBe('cancelled')
    expect(await readdir(out)).toEqual([])
  })

  it('deletes the partly written file and reports failure when a file cannot be read', async () => {
    const bad = join(user, 'data/generations/g1/generation.json')
    await chmod(bad, 0o000)
    const target = join(out, 'f.zip')
    await expect(exporter(target).run()).rejects.toThrow()
    await chmod(bad, 0o644)
    expect(events.at(-1)?.stage).toBe('failed')
    expect(await readdir(out)).toEqual([])
    await expect(stat(target)).rejects.toThrow()
  })
})
