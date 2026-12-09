import { mkdir, mkdtemp, readdir, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createCacheCleaner } from './clean'
import { realFs } from './fs'

let root: string // the generations folder
const put = async (path: string, size: number): Promise<void> => {
  await mkdir(join(root, path, '..'), { recursive: true })
  await writeFile(join(root, path), Buffer.alloc(size))
}
const exists = (path: string): Promise<boolean> =>
  stat(join(root, path)).then(
    () => true,
    () => false,
  )

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'mw-clean-'))
  await put('g1/versions/v1/thumb.jpg', 10)
  await put('g1/versions/v1/output.mp4', 1000)
  await put('g1/.render/job/a.mp4', 200)
  await put('g1/audio-work/voice.wav', 300)
  await put('busy/versions/v1/thumb.jpg', 5)
  await put('busy/.render/job/a.mp4', 50)
  await put('busy/audio-work/voice.wav', 70)
  await put('draft/audio-work/voice.wav', 90)
})

const cleaner = (finals: string[] = ['g1', 'busy']) =>
  createCacheCleaner({
    root,
    fs: realFs,
    ids: async () => ['g1', 'busy', 'draft'],
    isBusy: (id) => id === 'busy',
    isFinal: async (id) => finals.includes(id),
  })

describe('cache cleanup', () => {
  it('reports the same number on a dry run without deleting', async () => {
    const dry = await cleaner().clear({ dryRun: true })
    expect(dry.bytes).toBe(10 + 200 + 300)
    expect(await exists('g1/versions/v1/thumb.jpg')).toBe(true)
    expect(await exists('g1/.render')).toBe(true)
  })

  it('removes thumbnails, render temp folders and finished audio work', async () => {
    const real = await cleaner().clear({ dryRun: false })
    expect(real.bytes).toBe(510)
    expect(await exists('g1/versions/v1/thumb.jpg')).toBe(false)
    expect(await exists('g1/.render')).toBe(false)
    expect(await exists('g1/audio-work')).toBe(false)
  })

  it('never touches current version files', async () => {
    await cleaner().clear({ dryRun: false })
    expect(await exists('g1/versions/v1/output.mp4')).toBe(true)
    expect(await readdir(join(root, 'g1', 'versions', 'v1'))).toEqual(['output.mp4'])
  })

  it('leaves a busy generation alone', async () => {
    await cleaner().clear({ dryRun: false })
    expect(await exists('busy/versions/v1/thumb.jpg')).toBe(true)
    expect(await exists('busy/.render/job/a.mp4')).toBe(true)
    expect(await exists('busy/audio-work/voice.wav')).toBe(true)
  })

  it('keeps audio work of a generation that has no final yet', async () => {
    await cleaner().clear({ dryRun: false })
    expect(await exists('draft/audio-work/voice.wav')).toBe(true)
  })
})
