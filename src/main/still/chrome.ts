import { mkdir, rm, stat } from 'node:fs/promises'
import { join } from 'node:path'
import type { StillEvent } from '@shared/still'
import { pdfArgs, screenshotArgs } from './chrome-args'
import { previewNames } from './fake'
import { writePageCopy } from './page-copy'
import { previewHead, printHead } from './pdf-prepare'
import { planStill } from './plan'
import type { StillExporter, StillRequest } from './port'
import { runBrowser } from './run-browser'
import type { BrowserRun } from './run-browser'

type Deps = {
  /** The downloaded browser's path, or the name of what is missing. */
  browser: () => Promise<string | { missing: string }>
  /** Replaced by tests; the real one starts the browser as its own process. */
  run?: (file: string) => BrowserRun
}

const TMP = '.tmp'
const err = (error: string): StillEvent => ({ type: 'error', error })

/** StillExporter on the downloaded Chrome headless shell, one process per file, run one after the other (ADR 0015). */
export function createChromeStillExporter(deps: Deps): StillExporter {
  const runner = deps.run ?? ((file) => (args, signal) => runBrowser(file, args, signal))
  return {
    async *export(req: StillRequest): AsyncIterable<StillEvent> {
      if (req.signal.aborted) return yield err('Cancelled')
      const plan = await planStill(req.kind, req.compositionDir, req.maxCount)
      if (!plan.ok) return yield err(plan.error)
      const browser = await deps.browser()
      if (typeof browser !== 'string')
        return yield err(
          `${browser.missing} is not installed. Open Setup to install it, then retry.`,
        )
      const run = runner(browser)
      const tmp = join(req.outDir, TMP)
      const profileDir = join(tmp, 'profile')
      const names = previewNames(req.kind, plan.sources.length, plan.pages)
      const pdf = req.kind === 'pdf'
      /** Makes one file from one page copy; an error message, or undefined. */
      async function make(
        i: number,
        name: string,
        source: string,
        head: string,
        print: boolean,
      ): Promise<string | undefined> {
        const copy = await writePageCopy({
          source,
          compositionDir: req.compositionDir,
          tmpDir: tmp,
          name: `${i}${print ? 'p' : ''}.html`,
          headExtra: head,
        })
        if (!copy.ok) return copy.error
        const out = join(req.outDir, name)
        const args = print
          ? pdfArgs({ page: copy.file, out, profileDir })
          : screenshotArgs({ page: copy.file, out, canvas: req.canvas, profileDir })
        const problem = await run(args, req.signal)
        if (problem) return problem
        return (await stat(out).catch(() => undefined))?.size
          ? undefined
          : `The browser finished but wrote no file for ${name}.`
      }
      try {
        await mkdir(tmp, { recursive: true })
        if (pdf) {
          const problem = await make(0, 'output.pdf', plan.sources[0]!, printHead(req.canvas), true)
          if (problem) return yield err(problem)
        }
        for (const [i, name] of names.entries()) {
          yield { type: 'progress', index: i + 1, total: names.length }
          const head = pdf ? previewHead(req.canvas, i) : ''
          const problem = await make(i, name, plan.sources[pdf ? 0 : i]!, head, false)
          if (problem) return yield err(problem)
        }
        yield { type: 'done', files: names, output: pdf ? 'output.pdf' : names[0]! }
      } finally {
        await rm(tmp, { recursive: true, force: true })
      }
    },
  }
}
