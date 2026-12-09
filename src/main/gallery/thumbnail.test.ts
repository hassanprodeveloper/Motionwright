import { mkdtemp, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createFfmpegThumbnailer, thumbnailArgs } from './thumbnail'

let dir: string
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-thumb-'))
})
const exists = (f: string) =>
  stat(f).then(
    () => true,
    () => false,
  )

describe('thumbnailArgs', () => {
  it('grabs one scaled JPEG frame at the given second', () => {
    const args = thumbnailArgs('in.mp4', 'out.jpg', 1)
    expect(args).toEqual(expect.arrayContaining(['-ss', '1', '-i', 'in.mp4', '-frames:v', '1']))
    expect(args.at(-1)).toBe('out.jpg')
    expect(args.indexOf('-ss')).toBeLessThan(args.indexOf('-i'))
  })

  it('takes the first frame when no second is given', () => {
    expect(thumbnailArgs('in.mp4', 'out.jpg', 0)).not.toContain('-ss')
  })
})

describe('createFfmpegThumbnailer', () => {
  const out = () => join(dir, 'thumb.jpg')

  it('makes the frame at one second', async () => {
    const calls: string[][] = []
    const t = createFfmpegThumbnailer({
      ffmpegPath: async () => '/bin/ffmpeg',
      run: async (_file, args) => {
        calls.push(args)
        await writeFile(args.at(-1) ?? '', 'jpg')
      },
    })
    expect(await t.make('in.mp4', out())).toBe(true)
    expect(calls).toHaveLength(1)
    expect(calls[0]).toContain('-ss')
  })

  it('falls back to the first frame when the clip is shorter than a second', async () => {
    const calls: string[][] = []
    const t = createFfmpegThumbnailer({
      ffmpegPath: async () => '/bin/ffmpeg',
      run: async (_file, args) => {
        calls.push(args)
        if (!args.includes('-ss')) await writeFile(args.at(-1) ?? '', 'jpg')
      },
    })
    expect(await t.make('in.mp4', out())).toBe(true)
    expect(calls).toHaveLength(2)
    expect(await exists(out())).toBe(true)
  })

  it('returns false, never throws, when ffmpeg is missing or fails', async () => {
    const missing = createFfmpegThumbnailer({
      ffmpegPath: async () => undefined,
      run: async () => {},
    })
    expect(await missing.make('in.mp4', out())).toBe(false)
    const failing = createFfmpegThumbnailer({
      ffmpegPath: async () => '/bin/ffmpeg',
      run: async () => {
        throw new Error('boom')
      },
    })
    expect(await failing.make('in.mp4', out())).toBe(false)
  })

  it('makes one thumbnail at a time', async () => {
    let active = 0
    let peak = 0
    const t = createFfmpegThumbnailer({
      ffmpegPath: async () => '/bin/ffmpeg',
      run: async (_file, args) => {
        active++
        peak = Math.max(peak, active)
        await new Promise((r) => setTimeout(r, 10))
        await writeFile(args.at(-1) ?? '', 'jpg')
        active--
      },
    })
    await Promise.all(['a', 'b', 'c'].map((n) => t.make('in.mp4', join(dir, `${n}.jpg`))))
    expect(peak).toBe(1)
  })
})
