import { describe, expect, it } from 'vitest'
import { hyperframesTools, requireModule } from './modules'

const paths: Record<string, string> = {
  browser: '/m/chrome',
  ffmpeg: '/m/ffmpeg',
  ffprobe: '/m/ffprobe',
  hyperframes: '/m/hyperframes.js',
}
const lookup =
  (missing: string[] = []) =>
  async (id: string) =>
    missing.includes(id) ? undefined : paths[id]

describe('AC-47 module lookup', () => {
  it('requireModule returns the path, or names the module and Setup', async () => {
    expect(await requireModule(lookup(), 'ffmpeg')).toEqual({ ok: true, path: '/m/ffmpeg' })
    expect(await requireModule(lookup(['browser']), 'browser')).toEqual({
      ok: false,
      error: 'Chrome is not installed. Open Setup to install it, then retry.',
    })
  })
  it('hyperframesTools gathers all four paths, or names the first missing module', async () => {
    expect(await hyperframesTools(lookup())).toEqual({
      ok: true,
      tools: {
        script: '/m/hyperframes.js',
        browser: '/m/chrome',
        ffmpeg: '/m/ffmpeg',
        ffprobe: '/m/ffprobe',
      },
    })
    const r = await hyperframesTools(lookup(['ffprobe', 'hyperframes']))
    expect(r).toMatchObject({
      ok: false,
      error: expect.stringMatching(/^HyperFrames is not installed/),
    })
  })
})
