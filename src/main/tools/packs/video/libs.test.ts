import { existsSync, readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CompositionLib } from '@shared/motion-recipes'
import { fakeToolContext } from '../../../verify/testing/fake-context'
import { fakeHost } from '../../../verify/testing/fake-host'
import { runTool } from '../../../verify/testing/run-tool'
import { createVideoPack } from '.'
import { VideoWriteInput } from './inputs'
import { LIB_GLOBALS, findLibsDir, placeLibs } from './libs'
import { VIDEO_SKILL } from './skill'

const pack = createVideoPack(fakeHost())
const index = {
  path: 'index.html',
  content: '<div id="root" data-composition-id="main"></div><script src="libs/three.js"></script>',
}
const write = { name: 'cube', target: 'youtube-short', files: [index] }
const root = (dir: string) => join(dir, 'work', 'video', 'cube')

describe('composition libraries (spec 061 AC-3)', () => {
  it('ships one pinned classic script and licence per library, each naming package, version and licence', () => {
    const dir = findLibsDir()
    for (const lib of CompositionLib.options) {
      const text = readFileSync(join(dir, `${lib}.js`), 'utf8')
      expect(text.slice(0, 200)).toMatch(/^\/\*! \S+ \d+\.\d+\.\d+ \((MIT|ISC)\)/)
      expect(text.length).toBeLessThan(1_500_000)
      expect(existsSync(join(dir, `LICENSE-${lib}`))).toBe(true)
      expect(text).not.toMatch(/^\s*(import|export)\s/m) // classic script, not a module
    }
  })
  it('places only the libraries asked for, once each', async () => {
    const ctx = await fakeToolContext()
    const placed = await placeLibs(root(ctx.sessionDir), ['d3', 'three', 'd3'])
    expect(placed).toEqual(['libs/d3.js', 'libs/three.js'])
    expect(existsSync(join(root(ctx.sessionDir), 'libs', 'lottie.js'))).toBe(false)
  })
  it('video_write libs copies libs/<name>.js and says so', async () => {
    const ctx = await fakeToolContext()
    const o = await runTool(pack, 'video_write', { ...write, libs: ['three', 'animejs'] }, ctx)
    expect(o).toMatchObject({
      status: 'ok',
      summary: expect.stringContaining('Libraries: libs/three.js, libs/animejs.js'),
    })
    const three = await readFile(join(root(ctx.sessionDir), 'libs', 'three.js'), 'utf8')
    expect(three).toContain('THREE')
  })
  it('an unknown library is refused by the input schema, which names the allowed ids', () => {
    const r = VideoWriteInput.safeParse({ ...write, libs: ['jquery'] })
    expect(r.success).toBe(false)
    expect(JSON.stringify(r.error?.issues)).toContain('three')
  })
  it('a missing built file is a thrown error naming the problem, not a half-written folder', async () => {
    const ctx = await fakeToolContext()
    await expect(
      placeLibs(root(ctx.sessionDir), ['d3'], join(ctx.sessionDir, 'nope')),
    ).rejects.toThrow()
  })
  it('writing your own file into libs/ is refused with a fix naming the libs input', async () => {
    const ctx = await fakeToolContext()
    const files = [index, { path: 'libs/three.js', content: 'window.THREE = 1' }]
    const o = await runTool(pack, 'video_write', { ...write, files }, ctx)
    expect(o).toMatchObject({ status: 'error', fix: expect.stringContaining('libs:') })
    expect(existsSync(root(ctx.sessionDir))).toBe(false)
  })
  it('a CDN three URL is still refused', async () => {
    const ctx = await fakeToolContext()
    const cdn =
      '<script src="https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.min.js"></script>'
    const files = [{ path: 'index.html', content: cdn }]
    const o = await runTool(pack, 'video_write', { ...write, files, libs: ['three'] }, ctx)
    expect(o).toMatchObject({ status: 'error', error: expect.stringContaining('remote') })
  })
  it('the skill names every library global and forbids remote files', () => {
    for (const lib of CompositionLib.options) {
      expect(VIDEO_SKILL).toContain(`window.${LIB_GLOBALS[lib]}`)
      expect(VIDEO_SKILL).toContain(`libs/`)
    }
    expect(VIDEO_SKILL).toContain('no CDN URL')
  })
})
