import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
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
  it('lives under the session verify folder per output version', () => {
    expect(contactSheetPath('/s', 'o', 'v2')).toBe(
      join('/s', 'verify', 'o', 'v2', 'contact-sheet.png'),
    )
  })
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
    expect(html).toContain('grid-template-columns: repeat(2')
    expect(html).toContain('&lt;b&gt;2&lt;/b&gt;')
    expect(html).toContain('file:///tmp/a.png')
    expect(html).not.toMatch(/<script/i)
  })
  it('grabs one scaled frame with ffmpeg', () => {
    const args = keyframeArgs('/v.mp4', 3.5, '/out/f1.png', 320)
    expect(args).toEqual(
      expect.arrayContaining(['-ss', '3.5', '-i', '/v.mp4', '-frames:v', '1', '/out/f1.png']),
    )
    expect(args.join(' ')).toContain('scale=320:-2')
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
