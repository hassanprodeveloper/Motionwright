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
 * Runs the real Chrome headless shell that the Setup page installed (skipped when it is not installed).
 * It proves the exporter's flags on the pinned browser version and the offline and static rules.
 */
const browserPath = join(
  homedir(),
  'Library/Application Support/motionwright/tools/browser/158.0.8127.107/chrome-headless-shell-mac-x64/chrome-headless-shell',
)
const real = existsSync(browserPath)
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

describe.skipIf(!real)('StillExporter contract with the real browser', () => {
  runStillContract('ChromeStillExporter', {
    normal: exporter,
    hanging: exporter,
    failing: () => createChromeStillExporter({ browser: async () => '/no/such/browser' }),
  })
})
