import { mkdir, readFile, writeFile } from 'node:fs/promises'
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
