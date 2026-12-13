import { createHash } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CompositionLib } from '@shared/motion-recipes'
import { hyperframesEnv } from '../../../verify/checks/hyperframes-lint'
import { processHost } from '../../../verify/process'
import { REAL, realModulePath, realToolContext } from '../../../verify/testing/real-tools'
import { runTool } from '../../../verify/testing/run-tool'
import { workDir } from '../../../verify/workspace'
import { createVideoPack } from '.'
import { LIB_FIXTURES } from './libs-fixtures'

const signal = new AbortController().signal

/**
 * Spec 061 AC-3 proof: each library is written by video_write, then `hyperframes snapshot` (the renderer's own
 * seek path, real Chrome) captures the same two instants twice. Same instant = same pixels; different instants
 * differ, so the library really moves with the seek. Needs MW_REAL_TOOLS=1 MW_REAL_CHROME=<chrome> (no ffmpeg:
 * snapshots are PNGs); see real-tools.ts.
 */
describe.skipIf(!REAL)('composition libraries seek frame-exactly in real Chrome', () => {
  const hash = async (file: string): Promise<string> =>
    createHash('sha256')
      .update(await readFile(file))
      .digest('hex')

  const snapshot = async (script: string, dir: string, out: string): Promise<string[]> => {
    const run = await processHost.run(
      {
        file: process.execPath,
        args: [script, 'snapshot', dir, '--at', '0.25,0.75', '--no-end', '--out', out],
        env: hyperframesEnv(),
      },
      { signal },
    )
    expect(run.code, run.stderr).toBe(0)
    const names = (await readdir(out)).filter((n) => n.endsWith('.png')).sort()
    return Promise.all(names.map((n) => hash(join(out, n))))
  }

  it.each(CompositionLib.options)('%s', { timeout: 180_000 }, async (lib) => {
    const t = await realToolContext()
    const pack = createVideoPack(processHost)
    const files = [{ path: 'index.html', content: LIB_FIXTURES[lib] }]
    const written = await runTool(
      pack,
      'video_write',
      { name: `lib-${lib}`, target: 'square-video', files, libs: [lib] },
      t,
    )
    expect(written.status).toBe('ok')
    const dir = workDir(t.sessionDir, 'video', `lib-${lib}`)
    const script = (await realModulePath('hyperframes'))!
    const first = await snapshot(script, dir, join(t.sessionDir, 'snap-a'))
    const second = await snapshot(script, dir, join(t.sessionDir, 'snap-b'))
    expect(first).toHaveLength(2)
    expect(second).toEqual(first)
    expect(first[0]).not.toBe(first[1])
  })
})
