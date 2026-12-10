import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { makeKit } from '../assets/test-kit'
import type { Kit } from '../assets/test-kit'
import { createThumbnailer, thumbnailArgs } from './thumbnail'

let kit: Kit
beforeEach(async () => {
  kit = await makeKit()
})
afterEach(() => kit.cleanup())

describe('AC-7 video outputs get a thumbnail frame from ffmpeg', () => {
  it('args: seek to 1 s (or half a short video), one scaled frame', () => {
    expect(thumbnailArgs('/v/final.mp4', '/v/thumb.jpg', 10)).toEqual([
      '-ss',
      '1',
      '-i',
      '/v/final.mp4',
      '-frames:v',
      '1',
      '-vf',
      "scale='if(gt(iw,ih),480,-2)':'if(gt(iw,ih),-2,480)'",
      '-q:v',
      '4',
      '-y',
      '/v/thumb.jpg',
    ])
    expect(thumbnailArgs('/v/a.mp4', '/v/t.jpg', 1)[1]).toBe('0.5')
    expect(thumbnailArgs('/v/a.mp4', '/v/t.jpg')[1]).toBe('0.5')
  })

  it('runs the ffmpeg module once; an existing thumbnail is not remade', async () => {
    const calls: string[] = []
    const thumb = createThumbnailer({
      modulePath: async (id) => (id === 'ffmpeg' ? '/tools/ffmpeg/bin/ffmpeg' : undefined),
      run: async (bin, args) => {
        calls.push(bin)
        await writeFile(args.at(-1) ?? '', 'jpg')
      },
    })
    const target = join(kit.dataDir, 'thumb.jpg')
    expect(await thumb('/v/final.mp4', target, 10)).toBe(true)
    expect(await thumb('/v/final.mp4', target, 10)).toBe(true)
    expect(calls).toEqual(['/tools/ffmpeg/bin/ffmpeg'])
  })

  it('no ffmpeg or a failed run gives false, never an error', async () => {
    const none = createThumbnailer({
      modulePath: async () => undefined,
      run: async () => undefined,
    })
    expect(await none('/v/a.mp4', join(kit.dataDir, 't.jpg'))).toBe(false)
    const failing = createThumbnailer({
      modulePath: async () => '/ffmpeg',
      run: async () => {
        throw new Error('moov atom not found')
      },
    })
    expect(await failing('/v/a.mp4', join(kit.dataDir, 't.jpg'))).toBe(false)
  })
})
