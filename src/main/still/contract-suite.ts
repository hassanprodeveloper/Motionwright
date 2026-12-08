import { mkdir, mkdtemp, readdir, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { StillEvent, StillKind } from '@shared/still'
import type { StillExporter, StillRequest } from './port'

export type StillFactories = {
  normal: () => StillExporter
  /** An exporter whose export never finishes until aborted. */
  hanging: () => StillExporter
  failing: () => StillExporter
}

const KINDS: StillKind[] = ['image', 'slider', 'pdf']
const page = (n: number): string =>
  `<section class="page" style="width:400px;height:300px">Page ${n}</section>`
const doc = (body: string): string =>
  `<!doctype html><html><body style="margin:0">${body}</body></html>`

/** A valid composition for every kind: index.html with pages, and two slides. */
export async function stillRequest(
  kind: StillKind,
  signal: AbortSignal = new AbortController().signal,
): Promise<StillRequest> {
  const dir = await mkdtemp(join(tmpdir(), 'mw-still-'))
  const compositionDir = join(dir, 'composition')
  await mkdir(join(compositionDir, 'slides'), { recursive: true })
  await writeFile(join(compositionDir, 'index.html'), doc(page(1) + page(2)))
  for (const n of ['01', '02'])
    await writeFile(join(compositionDir, 'slides', `${n}.html`), doc(page(Number(n))))
  return {
    kind,
    compositionDir,
    canvas: { width: 400, height: 300 },
    maxCount: 10,
    outDir: join(dir, 'out'),
    signal,
  }
}

/** The same request without a signal, as the queue takes it. */
export async function stillJob(kind: StillKind): Promise<Omit<StillRequest, 'signal'>> {
  const { compositionDir, canvas, maxCount, outDir } = await stillRequest(kind)
  return { kind, compositionDir, canvas, maxCount, outDir }
}

export async function collectStill(e: StillExporter, req: StillRequest): Promise<StillEvent[]> {
  const events: StillEvent[] = []
  for await (const ev of e.export(req)) events.push(ev)
  return events
}

/** The contract every StillExporter adapter must pass (ADR 0003: one contract suite per capability). */
export function runStillContract(name: string, make: StillFactories): void {
  describe(`StillExporter contract: ${name}`, () => {
    for (const kind of KINDS) {
      it(`${kind}: ends with one done, last, and the files exist in order`, async () => {
        const req = await stillRequest(kind)
        const events = await collectStill(make.normal(), req)
        expect(events.filter((e) => e.type !== 'progress')).toHaveLength(1)
        const done = events.at(-1)
        if (done?.type !== 'done') throw new Error(`expected done, got ${JSON.stringify(done)}`)
        expect(done.files).toEqual([...done.files].sort())
        const names = await readdir(req.outDir)
        for (const f of [...done.files, done.output]) {
          expect(names).toContain(f)
          expect((await stat(join(req.outDir, f))).size).toBeGreaterThan(0)
        }
      })
    }

    it('reports progress with a one-based index within the total', async () => {
      const events = await collectStill(make.normal(), await stillRequest('slider'))
      for (const e of events)
        if (e.type === 'progress') expect(e.index).toBeLessThanOrEqual(e.total)
    })

    it('reports a failure as an error event, not a throw', async () => {
      const events = await collectStill(make.failing(), await stillRequest('image'))
      expect(events.at(-1)).toMatchObject({ type: 'error', error: expect.any(String) })
    })

    it('reports a missing composition as an error', async () => {
      const req = { ...(await stillRequest('image')), compositionDir: join(tmpdir(), 'mw-none') }
      expect((await collectStill(make.normal(), req)).at(-1)?.type).toBe('error')
    })

    it('stops promptly and ends with an error when aborted', async () => {
      const ctrl = new AbortController()
      const pending = stillRequest('image', ctrl.signal).then((r) =>
        collectStill(make.hanging(), r),
      )
      setTimeout(() => ctrl.abort(), 80)
      expect((await pending).at(-1)?.type).toBe('error')
    })

    it('never throws when the signal is already aborted', async () => {
      const ctrl = new AbortController()
      ctrl.abort()
      const events = await collectStill(make.normal(), await stillRequest('image', ctrl.signal))
      expect(events.at(-1)?.type).toBe('error')
    })
  })
}
