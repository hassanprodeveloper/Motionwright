import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createChromeStillExporter } from './chrome'
import { collectStill, stillRequest } from './contract-suite'
import { runStillContract } from './contract-suite'
import type { StillRequest } from './port'

/**
 * Runs the real Chrome headless shell that the Setup page installed when `MW_REAL_STILL=1` is set and it is installed: `MW_REAL_STILL=1 pnpm vitest run chrome.real`.
 * It proves the exporter's flags on the pinned browser version and the offline and static rules.
 */
const browserPath = join(
  homedir(),
  'Library/Application Support/motionwright/tools/browser/158.0.8127.107/chrome-headless-shell-mac-x64/chrome-headless-shell',
)
const real = existsSync(browserPath) && process.env['MW_REAL_STILL'] === '1'
const exporter = () => createChromeStillExporter({ browser: async () => browserPath })

const page = (body: string, head = ''): string =>
  `<!doctype html><html><head>${head}<style>html,body{margin:0;background:#fff}</style></head><body>${body}</body></html>`

async function withIndex(
  html: string,
  kind: StillRequest['kind'] = 'image',
): Promise<StillRequest> {
  const req = await stillRequest(kind)
  await writeFile(join(req.compositionDir, 'index.html'), html)
  return req
}

/** Width and height from a PNG header. */
const pngSize = (b: Buffer): [number, number] => [b.readUInt32BE(16), b.readUInt32BE(20)]

describe.skipIf(!real)('ChromeStillExporter with the real browser', () => {
  it('captures an image at exactly the canvas size', { timeout: 60_000 }, async () => {
    const req = {
      ...(await withIndex(page('<div style="width:400px;height:300px;background:#e44"></div>'))),
    }
    req.canvas = { width: 640, height: 360 }
    const last = (await collectStill(exporter(), req)).at(-1)
    expect(last).toMatchObject({ type: 'done', output: 'output.png' })
    expect(pngSize(await readFile(join(req.outDir, 'output.png')))).toEqual([640, 360])
  })

  it('runs no script and fetches nothing remote', { timeout: 60_000 }, async () => {
    const plain = await withIndex(
      page('<div style="width:400px;height:300px;background:#e44"></div>'),
    )
    const hostile = await withIndex(
      page(
        '<div style="width:400px;height:300px;background:#e44 url(https://example.com/x.png)"></div><img src="https://example.com/y.png" style="position:absolute;top:0;left:0"><script>document.body.style.background="lime"</script>',
      ),
    )
    await collectStill(exporter(), plain)
    const last = (await collectStill(exporter(), hostile)).at(-1)
    expect(last?.type).toBe('done')
    const a = await readFile(join(plain.outDir, 'output.png'))
    const b = await readFile(join(hostile.outDir, 'output.png'))
    // The broken remote image may leave a small icon; the lime background would change most of the image.
    expect(Math.abs(a.length - b.length)).toBeLessThan(2000)
    const ref = await withIndex(
      page('<div style="width:400px;height:300px;background:lime"></div>'),
    )
    await collectStill(exporter(), ref)
    expect((await readFile(join(ref.outDir, 'output.png'))).length).not.toBe(b.length)
  })

  it('draws a local image from the composition folder', { timeout: 60_000 }, async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-local-'))
    await mkdir(join(dir, 'composition'), { recursive: true })
    const req = await withIndex(page('<img src="logo.svg" width="400" height="300">'))
    await writeFile(
      join(req.compositionDir, 'logo.svg'),
      '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="#00f"/></svg>',
    )
    const withLogo = await collectStill(exporter(), req)
    expect(withLogo.at(-1)?.type).toBe('done')
    const blank = await withIndex(page('<img src="missing.svg" width="400" height="300">'))
    await collectStill(exporter(), blank)
    const a = await readFile(join(req.outDir, 'output.png'))
    const b = await readFile(join(blank.outDir, 'output.png'))
    expect(a.equals(b)).toBe(false)
  })
})

describe.skipIf(!real)('ChromeStillExporter slider with the real browser', () => {
  it('makes one PNG of the canvas size per slide, in order', { timeout: 90_000 }, async () => {
    const req = await stillRequest('slider')
    const last = (await collectStill(exporter(), req)).at(-1)
    expect(last).toMatchObject({ type: 'done', files: ['slide-01.png', 'slide-02.png'] })
    for (const f of ['slide-01.png', 'slide-02.png'])
      expect(pngSize(await readFile(join(req.outDir, f)))).toEqual([400, 300])
  })
})

describe.skipIf(!real)('ChromeStillExporter pdf with the real browser', () => {
  it('prints one PDF page per section and previews each page', { timeout: 90_000 }, async () => {
    const req = await stillRequest('pdf')
    const last = (await collectStill(exporter(), req)).at(-1)
    expect(last).toMatchObject({
      type: 'done',
      files: ['page-01.png', 'page-02.png'],
      output: 'output.pdf',
    })
    const pdf = (await readFile(join(req.outDir, 'output.pdf'))).toString('latin1')
    expect(pdf.startsWith('%PDF')).toBe(true)
    expect(pdf).toMatch(/\/Count 2\b/)
    const box = /\/MediaBox \[([\d. ]+)\]/.exec(pdf)?.[1]
    const [w, h] = box!.split(' ').slice(2).map(Number)
    expect([Math.round(w!), Math.round(h!)]).toEqual([300, 225]) // 400 x 300 CSS px
    for (const f of ['page-01.png', 'page-02.png'])
      expect(pngSize(await readFile(join(req.outDir, f)))).toEqual([400, 300])
  })

  it('shows a different page in each preview', { timeout: 90_000 }, async () => {
    const req = await stillRequest('pdf')
    await writeFile(
      join(req.compositionDir, 'index.html'),
      page(
        '<section class="page" style="background:#e00"></section><section class="page" style="background:#00e"></section>',
      ),
    )
    await collectStill(exporter(), req)
    const a = await readFile(join(req.outDir, 'page-01.png'))
    const b = await readFile(join(req.outDir, 'page-02.png'))
    expect(a.equals(b)).toBe(false)
  })
})

describe.skipIf(!real)('StillExporter contract with the real browser', () => {
  runStillContract('ChromeStillExporter', {
    normal: exporter,
    hanging: exporter,
    failing: () => createChromeStillExporter({ browser: async () => '/no/such/browser' }),
  })
})
