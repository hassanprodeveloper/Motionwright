import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { appendFile, mkdtemp, readFile, rm, statfs } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { createRun } from '../claude/probe'
import { createChatterbox } from '../audio/chatterbox'
import { speakCloned } from '../audio/clone-narration'
import { enginePaths } from '../audio/voice-engine-paths'
import { readWav } from '../audio/wav'
import { downloadFile } from './download'
import { loadManifests } from './registry'
import { createModuleService } from './service'
import { createStateStore } from './state'

vi.setConfig({ testTimeout: 7_200_000 })

/**
 * The voice engine installed through the app's own module service (the code Setup calls) into a TEMP tools folder,
 * never the user's app data, then one real clone line from that install. About 3.5 GB of downloads and a slow CPU
 * run. Opt in with MW_REAL_INSTALL=1 and MW_FFMPEG (an ffmpeg binary). Darwin x64 only. Skipped otherwise.
 */
const ffmpegPath = process.env['MW_FFMPEG']
const reference = join(import.meta.dirname, '..', '..', '..', 'assets', 'voices', 'Zephyr.wav')
const ready = process.env['MW_REAL_INSTALL'] && ffmpegPath && existsSync(reference)
const real = ready ? describe : describe.skip

const sha256 = async (file: string): Promise<string> =>
  createHash('sha256')
    .update(await readFile(file))
    .digest('hex')
const run = (file: string, args: string[]): Promise<void> =>
  new Promise((resolve, reject) =>
    execFile(file, args, { timeout: 180_000 }, (e) => (e ? reject(e) : resolve())),
  )
// The numbers go to a file too: the reporter does not show console output of a passing test.
const note = (line: string): Promise<void> => {
  console.info(line)
  return appendFile(join(tmpdir(), 'mw-install-real-report.txt'), `${line}\n`)
}
const secs = (from: number): string => `${String((Date.now() - from) / 1000)} s`

real('voice-engine installed by the module service, then a real clone line', () => {
  it('downloads, verifies, installs, passes the health check and speaks', async () => {
    // MW_REAL_INSTALL_DIR (a temp folder) lets a rerun resume downloads; a failed run keeps its folder to inspect.
    const toolsDir =
      process.env['MW_REAL_INSTALL_DIR'] ?? (await mkdtemp(join(tmpdir(), 'mw-install-real-')))
    const t0 = Date.now()
    const phases: string[] = []
    let hashed = 0
    const verifying: typeof downloadFile = async (opts) => {
      await downloadFile(opts)
      // The pipeline already checked; check again from the outside that every file on disk matches the manifest.
      expect(await sha256(opts.dest)).toBe(opts.sha256)
      hashed += 1
    }
    try {
      const service = createModuleService({
        manifests: loadManifests(),
        toolsDir,
        platform: 'darwin',
        arch: 'x64',
        state: createStateStore(toolsDir),
        run: createRun(15_000),
        runLong: createRun(600_000),
        freeDiskBytes: async () => {
          const s = await statfs(toolsDir)
          return s.bavail * s.bsize
        },
        bundledTarget: () => ({ file: process.execPath, args: [] }),
        onChange: (v) => {
          if (v.id !== 'voice-engine') return
          if (phases.at(-1)?.split(' @')[0] !== v.state) phases.push(`${v.state} @${secs(t0)}`)
        },
        download: verifying,
      })
      const view = await service.install('voice-engine')
      await note(
        `install: ${JSON.stringify(view)}; phases ${phases.join(' > ')}; hashed ${String(hashed)} files`,
      )
      expect(view.error).toBeUndefined()
      expect(view.state).toBe('ready') // 'ready' means the manifest health command passed
      expect(hashed).toBe(69) // the Python archive plus 63 wheels and 5 model files

      const paths = enginePaths(join(toolsDir, 'voice-engine', view.version), 'darwin', 'x64')
      const started = Date.now()
      const dir = await mkdtemp(join(tmpdir(), 'mw-install-speak-'))
      const out = await speakCloned(
        {
          lines: [{ text: 'Welcome back to the show.' }],
          voice: { reference },
          workDir: dir,
          takes: 1,
          seed: 11,
        },
        {
          port: createChatterbox({
            engine: async () => paths,
            script: join(import.meta.dirname, '..', 'audio', 'sidecar', 'chatterbox.py'),
            run: createRun(180_000),
            device: 'cpu',
          }),
          ffmpeg: async () => ffmpegPath,
          run,
        },
      )
      const wav = readWav(await readFile(out.file))
      await note(
        `speak from installed engine: ${secs(started)} wall, ${String(wav.seconds)} s of audio`,
      )
      expect(wav.seconds).toBeGreaterThan(0.8)
      await rm(dir, { recursive: true, force: true })
      await rm(toolsDir, { recursive: true, force: true })
    } catch (error) {
      console.info(`kept ${toolsDir} for inspection`)
      throw error
    }
  })
})
