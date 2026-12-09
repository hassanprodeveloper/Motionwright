import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { describe, expect, it } from 'vitest'
import { runStillContract, collectStill, stillRequest } from './contract-suite'
import { createChromeStillExporter } from './chrome'
import { TINY_PNG } from './fake'
import type { BrowserRun } from './run-browser'

type Mode = 'normal' | 'failing' | 'hanging'

/** A browser stand-in: writes the file named by --screenshot or --print-to-pdf, or fails, or waits for abort. */
export const fakeBrowser =
  (mode: Mode, calls: string[][] = []): BrowserRun =>
  async (args, signal) => {
    calls.push(args)
    if (mode === 'failing') return 'The browser stopped with code 1: boom'
    if (mode === 'hanging')
      await new Promise<void>((r) => signal.addEventListener('abort', () => r(), { once: true }))
    if (signal.aborted) return 'Cancelled'
    const shot = args.find((a) => a.startsWith('--screenshot='))?.slice(13)
    const pdf = args.find((a) => a.startsWith('--print-to-pdf='))?.slice(15)
    const out = shot ?? pdf!
    await mkdir(dirname(out), { recursive: true })
    await writeFile(out, shot ? TINY_PNG : '%PDF-fake')
    return undefined
  }

const make = (mode: Mode, calls?: string[][]) =>
  createChromeStillExporter({
    browser: async () => '/fake/browser',
    run: () => fakeBrowser(mode, calls),
  })

runStillContract('ChromeStillExporter (fake browser process)', {
  normal: () => make('normal'),
  hanging: () => make('hanging'),
  failing: () => make('failing'),
})

describe('ChromeStillExporter image', () => {
  it('runs the browser once, at the canvas size, on a copy of the page', async () => {
    const calls: string[][] = []
    const req = await stillRequest('image')
    const events = await collectStill(make('normal', calls), req)
    expect(events.at(-1)).toMatchObject({
      type: 'done',
      files: ['output.png'],
      output: 'output.png',
    })
    expect(calls).toHaveLength(1)
    expect(calls[0]).toContain('--window-size=400,300')
    expect(calls[0]!.at(-1)).not.toContain(req.compositionDir)
  })

  it('leaves no temporary files behind', async () => {
    const req = await stillRequest('image')
    await collectStill(make('normal'), req)
    await expect(readFile(`${req.outDir}/.tmp/0.html`)).rejects.toThrow()
  })

  it('says which tool is missing instead of starting', async () => {
    const e = createChromeStillExporter({
      browser: async () => ({ missing: 'The browser engine' }),
    })
    const last = (await collectStill(e, await stillRequest('image'))).at(-1)
    expect(last).toMatchObject({ type: 'error', error: expect.stringContaining('not installed') })
  })

  it('reports a page that points outside the composition folder', async () => {
    const req = await stillRequest('image')
    await writeFile(`${req.compositionDir}/index.html`, '<img src="../../x.png">')
    const last = (await collectStill(make('normal'), req)).at(-1)
    expect(last).toMatchObject({ type: 'error', error: expect.stringContaining('outside') })
  })
})

describe('ChromeStillExporter slider', () => {
  it('captures each slide in order to slide-NN.png', async () => {
    const calls: string[][] = []
    const req = await stillRequest('slider')
    const events = await collectStill(make('normal', calls), req)
    expect(events.at(-1)).toMatchObject({
      type: 'done',
      files: ['slide-01.png', 'slide-02.png'],
      output: 'slide-01.png',
    })
    expect(
      calls.map((c) =>
        c
          .find((a) => a.startsWith('--screenshot='))
          ?.split('/')
          .at(-1),
      ),
    ).toEqual(['slide-01.png', 'slide-02.png'])
    expect(events.filter((e) => e.type === 'progress')).toEqual([
      { type: 'progress', index: 1, total: 2 },
      { type: 'progress', index: 2, total: 2 },
    ])
  })

  it('stops at the first missing slide with a clear error and runs no browser', async () => {
    const calls: string[][] = []
    const req = await stillRequest('slider')
    await rm(`${req.compositionDir}/slides/01.html`)
    const last = (await collectStill(make('normal', calls), req)).at(-1)
    expect(last).toMatchObject({ type: 'error', error: expect.stringContaining('01.html') })
    expect(calls).toHaveLength(0)
  })
})

describe('ChromeStillExporter pdf', () => {
  const pages = (n: number): string =>
    Array.from({ length: n }, () => '<section class="page">x</section>').join('')

  it('prints once, then makes one preview per page, and reports the pdf as the output', async () => {
    const calls: string[][] = []
    const req = { ...(await stillRequest('pdf')), maxCount: 20 }
    const events = await collectStill(make('normal', calls), req)
    expect(events.at(-1)).toMatchObject({
      type: 'done',
      files: ['page-01.png', 'page-02.png'],
      output: 'output.pdf',
    })
    expect(calls).toHaveLength(3)
    expect(calls[0]!.some((a) => a.startsWith('--print-to-pdf='))).toBe(true)
    expect(calls.slice(1).every((c) => c.some((a) => a.startsWith('--screenshot=')))).toBe(true)
    expect(events.filter((e) => e.type === 'progress')).toHaveLength(2)
  })

  it('injects the page size into the printed copy but leaves the composition untouched', async () => {
    const req = { ...(await stillRequest('pdf')), maxCount: 20 }
    const before = await readFile(`${req.compositionDir}/index.html`, 'utf8')
    const seen: string[] = []
    const e = createChromeStillExporter({
      browser: async () => '/fake/browser',
      run: () => async (args) => {
        const url = args.at(-1)!.replace('file://', '')
        seen.push(await readFile(url, 'utf8'))
        const out = args.find(
          (a) => a.startsWith('--print-to-pdf=') || a.startsWith('--screenshot='),
        )!
        await writeFile(out.slice(out.indexOf('=') + 1), 'x')
        return undefined
      },
    })
    await collectStill(e, req)
    expect(seen[0]).toContain('@page{size:400px 300px;margin:0}')
    expect(await readFile(`${req.compositionDir}/index.html`, 'utf8')).toBe(before)
  })

  it('refuses more than 20 pages without starting the browser', async () => {
    const calls: string[][] = []
    const req = { ...(await stillRequest('pdf')), maxCount: 20 }
    await writeFile(`${req.compositionDir}/index.html`, pages(21))
    const last = (await collectStill(make('normal', calls), req)).at(-1)
    expect(last).toMatchObject({ type: 'error', error: expect.stringContaining('20') })
    expect(calls).toHaveLength(0)
  })
})
