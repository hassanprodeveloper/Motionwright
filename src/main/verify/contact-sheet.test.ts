import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseHTML } from 'linkedom'
import { describe, expect, it } from 'vitest'
import {
  contactSheetHtml,
  contactSheetPath,
  frameTimes,
  keyframeArgs,
  makeContactSheet,
} from './contact-sheet'
import { fakeHost } from './testing/fake-host'

describe('AC-35 contact sheets', () => {
  it('spreads keyframe times evenly and never takes the very end', () => {
    expect(frameTimes(12, 6)).toEqual([1, 3, 5, 7, 9, 11])
    expect(frameTimes(3, 4).every((t) => t > 0 && t < 3)).toBe(true)
  })
  it('lays cells out in a grid with escaped labels and local files only', () => {
    const html = contactSheetHtml(
      [
        { src: '/tmp/a.png', label: '0:01' },
        { src: '/tmp/b.png', label: '<b>2</b>' },
      ],
      2,
    )
    const { document } = parseHTML(html)
    expect([...document.querySelectorAll('img')].map((i) => i.getAttribute('src'))).toEqual([
      'file:///tmp/a.png',
      'file:///tmp/b.png',
    ])
    expect(document.body.textContent).toContain('<b>2</b>')
    expect(document.querySelector('b')).toBeNull()
    expect(document.querySelector('script')).toBeNull()
  })
  it('grabs one scaled frame with ffmpeg', () => {
    const args = keyframeArgs('/v.mp4', 3.5, '/out/f1.png', 320)
    expect(args).toEqual(
      expect.arrayContaining(['-ss', '3.5', '-i', '/v.mp4', '-frames:v', '1', '/out/f1.png']),
    )
    expect(args.join(' ')).toContain('scale=320:-2')
  })
  it('S5 composites a transparent frame on a checkerboard, decoding webm alpha with libvpx', () => {
    const webm = keyframeArgs('/v.webm', 1, '/o.png', 320, true)
    expect(webm.slice(0, 6)).toEqual(['-y', '-c:v', 'libvpx-vp9', '-ss', '1', '-i'])
    expect(webm.join(' ')).toContain('overlay=format=auto')
    const mov = keyframeArgs('/v.mov', 1, '/o.png', 320, true)
    expect(mov).not.toContain('libvpx-vp9')
    expect(mov.join(' ')).toContain('geq=')
    expect(keyframeArgs('/v.mp4', 1, '/o.png', 320)).not.toContain('-filter_complex')
  })
  it('the sheet gets wider with more columns', async () => {
    const width = async (columns: number) => {
      const host = fakeHost()
      const out = join(await mkdtemp(join(tmpdir(), 'mw-sheet-')), 'contact-sheet.png')
      const cells = [1, 2, 3, 4].map((i) => ({ src: `/f${i}.png`, label: `${i}` }))
      await makeContactSheet(host, {
        browser: '/fake/chrome',
        cells,
        columns,
        out,
        signal: new AbortController().signal,
      })
      const size = host.calls[0]!.args.find((a) => a.startsWith('--window-size='))!
      return Number(size.slice('--window-size='.length).split(',')[0])
    }
    expect(await width(2)).toBe(2 * (await width(1)))
  })
  it('screenshots the grid page with Chrome and returns the sheet path', async () => {
    const host = fakeHost()
    const out = join(await mkdtemp(join(tmpdir(), 'mw-sheet-')), 'contact-sheet.png')
    const r = await makeContactSheet(host, {
      browser: '/fake/chrome',
      cells: [{ src: '/a.png', label: '1' }],
      columns: 1,
      out,
      signal: new AbortController().signal,
    })
    expect(r).toBe(out)
    expect(host.calls[0]!.file).toBe('/fake/chrome')
    expect(host.calls[0]!.args).toContain(`--screenshot=${out}`)
  })
})

describe('AC-35 contact sheet path', () => {
  it('lives under the session verify folder per output version', () => {
    expect(contactSheetPath('/s', 'o', 'v2')).toBe(
      join('/s', 'verify', 'o', 'v2', 'contact-sheet.png'),
    )
  })
})
