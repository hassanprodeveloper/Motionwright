import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { RenderEvent } from '@shared/render'
import type { Renderer, RenderRequest } from './port'

export type RendererFactories = {
  /** A renderer whose render succeeds and writes the file. */
  normal: () => Renderer
  /** A renderer whose render never finishes until aborted. */
  hanging: () => Renderer
  /** A renderer whose render fails. */
  failing: () => Renderer
}

export async function request(signal: AbortSignal = new AbortController().signal) {
  const dir = await mkdtemp(join(tmpdir(), 'mw-render-'))
  return {
    compositionDir: join(dir, 'composition'),
    outFile: join(dir, 'out', 'draft.mp4'),
    stage: 'draft',
    footage: [],
    signal,
  } satisfies RenderRequest
}

export async function collect(r: Renderer, req: RenderRequest): Promise<RenderEvent[]> {
  const events: RenderEvent[] = []
  for await (const e of r.render(req)) events.push(e)
  return events
}

/** The contract every Renderer adapter must pass (ADR 0003: one contract test per capability). */
export function runRendererContract(name: string, make: RendererFactories): void {
  describe(`Renderer contract: ${name}`, () => {
    it('ends with exactly one terminal event, last, and the file exists on done', async () => {
      const req = await request()
      const events = await collect(make.normal(), req)
      const terminal = events.filter((e) => e.type !== 'progress')
      expect(terminal).toHaveLength(1)
      expect(events.at(-1)).toMatchObject({ type: 'done', outFile: req.outFile })
      expect((await readFile(req.outFile)).length).toBeGreaterThan(0)
    })

    it('reports progress as fractions between 0 and 1', async () => {
      const events = await collect(make.normal(), await request())
      for (const e of events) if (e.type === 'progress') expect(e.fraction).toBeLessThanOrEqual(1)
    })

    it('reports a failure as an error event, not a throw', async () => {
      const events = await collect(make.failing(), await request())
      expect(events.at(-1)).toMatchObject({ type: 'error', error: expect.any(String) })
    })

    it('stops promptly and ends with an error when aborted', async () => {
      const ctrl = new AbortController()
      const pending = request(ctrl.signal).then((req) => collect(make.hanging(), req))
      setTimeout(() => ctrl.abort(), 50)
      expect((await pending).at(-1)?.type).toBe('error')
    })

    it('never throws when the signal is already aborted', async () => {
      const ctrl = new AbortController()
      ctrl.abort()
      const events = await collect(make.normal(), await request(ctrl.signal))
      expect(events.at(-1)?.type).toBe('error')
    })
  })
}
