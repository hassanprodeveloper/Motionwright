import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { Renderer } from './port'

export type FakeRenderStep =
  | { progress: number; stage?: string }
  | { fail: string }
  | { hang: true }

/** Scripted renderer for tests and demos. On success it writes a small placeholder file to `outFile`. */
export function createFakeRenderer(
  script: FakeRenderStep[] | ((stage: 'draft' | 'final') => FakeRenderStep[]) = [{ progress: 0.5 }],
): Renderer {
  return {
    async *render(request) {
      const fail = (error: string) => ({ type: 'error' as const, error })
      const steps = typeof script === 'function' ? script(request.stage) : script
      for (const step of steps) {
        if (request.signal.aborted) return yield fail('Cancelled')
        if ('progress' in step)
          yield { type: 'progress', fraction: step.progress, stage: step.stage }
        else if ('fail' in step) return yield fail(step.fail)
        else
          await new Promise<void>((resolve) =>
            request.signal.addEventListener('abort', () => resolve(), { once: true }),
          )
      }
      if (request.signal.aborted) return yield fail('Cancelled')
      await mkdir(dirname(request.outFile), { recursive: true })
      await writeFile(request.outFile, `fake ${request.stage} video`)
      yield { type: 'done', outFile: request.outFile }
    },
  }
}
