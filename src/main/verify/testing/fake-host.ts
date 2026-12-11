import { writeFile } from 'node:fs/promises'
import type { Layout } from '@shared/verify'
import type { CreativeHost, ProcessResult } from '../host'

export type ProcessCall = { file: string; args: string[]; env?: Record<string, string | undefined> }
type OnRun = (
  call: ProcessCall,
  onLine?: (line: string) => void,
) => Promise<ProcessResult> | ProcessResult

/**
 * A host with fake programs. `onRun` decides what each process does; by default every run exits 0 and writes
 * the file named by `--screenshot=`, `--print-to-pdf=`, `-o <file>` or the last argument.
 */
export function fakeHost(onRun?: OnRun): CreativeHost & { calls: ProcessCall[] } {
  const calls: ProcessCall[] = []
  const defaultRun = async (call: ProcessCall): Promise<ProcessResult> => {
    const flag = call.args.find(
      (a) => a.startsWith('--screenshot=') || a.startsWith('--print-to-pdf='),
    )
    const o = call.args.indexOf('-o')
    const out = flag
      ? flag.slice(flag.indexOf('=') + 1)
      : o >= 0
        ? call.args[o + 1]
        : call.args.at(-1)
    if (out && !out.startsWith('file:')) await writeFile(out, 'fake')
    return { code: 0, stdout: '', stderr: '' }
  }
  return {
    calls,
    run: async (cmd, opts) => {
      calls.push(cmd)
      return onRun ? onRun(cmd, opts.onLine) : defaultRun(cmd)
    },
    now: () => new Date('2026-12-11T10:00:00.000Z'),
  }
}

/** An `onRun` where Chrome `--dump-dom` returns `layout` (see measure.ts) and every other run writes its file. */
export const chromeWithLayout =
  (layout: Layout) =>
  async (call: ProcessCall): Promise<ProcessResult> => {
    if (call.args.includes('--dump-dom')) {
      const json = JSON.stringify(layout)
      return {
        code: 0,
        stdout: `<script type="application/json" id="mw-layout">${json}</script>`,
        stderr: '',
      }
    }
    const shot = call.args.find((a) => a.startsWith('--screenshot='))
    await writeFile(shot ? shot.slice('--screenshot='.length) : call.args.at(-1)!, 'png')
    return { code: 0, stdout: '', stderr: '' }
  }

/** Module paths the fake context reports; `missing` ones resolve to undefined. */
export const FAKE_MODULES: Record<string, string> = {
  browser: '/fake/chrome',
  ffmpeg: '/fake/ffmpeg',
  ffprobe: '/fake/ffprobe',
  hyperframes: '/fake/hyperframes.js',
}
