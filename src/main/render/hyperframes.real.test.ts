import { cp } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { collect, request } from './contract-suite'
import { createHyperframesRenderer } from './hyperframes'

/**
 * Manual check against the real Hyperframes with the tools the Setup page installed:
 * `MW_REAL_COMPOSITION=/path/to/composition pnpm vitest run hyperframes.real`. Renders a draft and cancels a render.
 */
const composition = process.env['MW_REAL_COMPOSITION']
const tools = join(homedir(), 'Library', 'Application Support', 'Motionwright', 'tools')
const electron = join(
  import.meta.dirname,
  '../../../node_modules/electron/dist/Electron.app/Contents/MacOS/Electron',
)

const renderer = () =>
  createHyperframesRenderer({
    target: () => ({
      file: electron,
      args: [join(import.meta.dirname, '../../../node_modules/hyperframes/bin/hyperframes.mjs')],
    }),
    tools: async () => ({
      browser: join(
        tools,
        'browser/158.0.8127.107/chrome-headless-shell-mac-x64/chrome-headless-shell',
      ),
      ffmpeg: join(tools, 'ffmpeg/6.1.1/ffmpeg'),
      ffprobe: join(tools, 'ffprobe/6.1.1/ffprobe'),
    }),
  })

describe.skipIf(!composition)('HyperframesRenderer with the real Hyperframes', () => {
  it(
    'renders a draft with real progress, then cancels a render without leaving processes',
    { timeout: 180_000 },
    async () => {
      const req = await request()
      await cp(composition ?? '', req.compositionDir, { recursive: true })
      const events = await collect(renderer(), req)
      expect(events.at(-1)).toMatchObject({ type: 'done' })
      expect(events.filter((e) => e.type === 'progress').length).toBeGreaterThan(5)

      const ctrl = new AbortController()
      const again = await request(ctrl.signal)
      await cp(composition ?? '', again.compositionDir, { recursive: true })
      const pending = collect(renderer(), { ...again, signal: ctrl.signal, stage: 'final' })
      await new Promise((r) => setTimeout(r, 6000))
      ctrl.abort()
      expect((await pending).at(-1)).toMatchObject({ type: 'error' })
      await new Promise((r) => setTimeout(r, 1500))
      const left = (() => {
        try {
          return execFileSync('pgrep', ['-f', again.compositionDir]).toString().trim()
        } catch {
          return ''
        }
      })()
      expect(left).toBe('')
    },
  )
})
