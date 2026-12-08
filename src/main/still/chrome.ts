import { mkdir, rm, stat } from 'node:fs/promises'
import { join } from 'node:path'
import type { StillEvent } from '@shared/still'
import { screenshotArgs } from './chrome-args'
import { writePageCopy } from './page-copy'
import { planStill } from './plan'
import type { StillExporter, StillRequest } from './port'
import { runBrowser } from './run-browser'
import type { BrowserRun } from './run-browser'
import { previewNames } from './fake'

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
      const plan = await planStill(req.kind, req.compositionDir)
      if (!plan.ok) return yield err(plan.error)
      const browser = await deps.browser()
      if (typeof browser !== 'string')
        return yield err(
          `${browser.missing} is not installed. Open Setup to install it, then retry.`,
        )
      const run = runner(browser)
      const tmp = join(req.outDir, TMP)
      try {
        await mkdir(tmp, { recursive: true })
        const names = previewNames(req.kind, plan.sources.length, plan.pages)
        for (const [i, name] of names.entries()) {
          yield { type: 'progress', index: i + 1, total: names.length }
          const copy = await writePageCopy({
            source: plan.sources[i]!,
            compositionDir: req.compositionDir,
            tmpDir: tmp,
            name: `${i}.html`,
          })
          if (!copy.ok) return yield err(copy.error)
          const out = join(req.outDir, name)
          const problem = await run(
            screenshotArgs({
              page: copy.file,
              out,
              canvas: req.canvas,
              profileDir: join(tmp, 'profile'),
            }),
            req.signal,
          )
          if (problem) return yield err(problem)
          if (!(await stat(out).catch(() => undefined))?.size)
            return yield err(`The browser finished but wrote no image for ${name}.`)
        }
        yield { type: 'done', files: names, output: names[0]! }
      } finally {
        await rm(tmp, { recursive: true, force: true })
      }
    },
  }
}
