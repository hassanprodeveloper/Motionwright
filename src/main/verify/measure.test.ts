import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { textBox } from './testing/fixtures'
import { MEASURE_SCRIPT_ID, measureLayout, measureScript, parseMeasuredDom } from './measure'
import { fakeHost } from './testing/fake-host'

const layout = { canvas: { width: 1280, height: 720 }, boxes: [textBox()] }

describe('AC-38 layout measurement in Chrome', () => {
  it('the script writes JSON into the layout script tag and reads computed styles', () => {
    const s = measureScript()
    expect(s).toContain(MEASURE_SCRIPT_ID)
    expect(s).toContain('getComputedStyle')
    expect(s).toContain('getBoundingClientRect')
  })
  it('reads the Layout back from the dumped DOM', () => {
    const dom = `<html><body><script type="application/json" id="${MEASURE_SCRIPT_ID}">${JSON.stringify(layout)}</script></body></html>`
    expect(parseMeasuredDom(dom)).toEqual(layout)
  })
  it('throws a readable error when the layout is missing or invalid', () => {
    expect(() => parseMeasuredDom('<html></html>')).toThrow(/layout/i)
    expect(() =>
      parseMeasuredDom(`<script id="${MEASURE_SCRIPT_ID}">{"canvas":1}</script>`),
    ).toThrow(/layout/i)
  })
  it('measures each page with --dump-dom and merges pages', async () => {
    const dom = `<script type="application/json" id="${MEASURE_SCRIPT_ID}">${JSON.stringify(layout)}</script>`
    const host = fakeHost(() => ({ code: 0, stdout: dom, stderr: '' }))
    const root = await mkdtemp(join(tmpdir(), 'mw-measure-'))
    await mkdir(join(root, 'slides'))
    const pages = ['01', '02'].map((n) => join(root, 'slides', `${n}.html`))
    for (const p of pages) await writeFile(p, '<html><head></head><body><h1>Hi</h1></body></html>')
    const r = await measureLayout(host, {
      browser: '/fake/chrome',
      pages,
      canvas: layout.canvas,
      workRoot: root,
      signal: new AbortController().signal,
    })
    expect(host.calls).toHaveLength(2)
    expect(host.calls[0]!.args).toContain('--dump-dom')
    expect(r.boxes.map((b) => b.page)).toEqual([0, 1])
  })
})
