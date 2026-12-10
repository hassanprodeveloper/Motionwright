import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { createChatterbox } from '../audio/chatterbox'
import { speakCloned } from '../audio/clone-narration'
import { enginePaths } from '../audio/voice-engine-paths'
import { readWav } from '../audio/wav'
import { createRun } from '../claude/probe'
import { parseProbe, probeArgs } from '../library/probe'
import type { Probe } from '../library/probe'
import { createLibraryStore } from '../library/store'
import { createOwnVoices } from './own'

vi.setConfig({ testTimeout: 1_800_000 })

/**
 * End to end for "My voice" (spec 038): add a voice through the real own-voice service (real ffprobe and ffmpeg
 * conversion, temp library folder), then speak two lines in it with the real voice engine. Opt in with
 * MW_REAL_SPEECH=1, MW_VOICE_ENGINE_DIR (an installed engine folder), MW_FFMPEG and MW_FFPROBE (binaries).
 * Never touches the user's own app data. Slow on the CPU. Skipped otherwise.
 */
const moduleDir = process.env['MW_REAL_SPEECH'] ? process.env['MW_VOICE_ENGINE_DIR'] : undefined
const ffmpegPath = process.env['MW_FFMPEG']
const ffprobePath = process.env['MW_FFPROBE']
const paths = moduleDir ? enginePaths(moduleDir) : undefined
const picked = join(import.meta.dirname, '..', '..', '..', 'assets', 'voices', 'Kore.wav')
const ready = paths && existsSync(paths.python) && existsSync(picked) && ffmpegPath && ffprobePath
const real = ready ? describe : describe.skip

const run = (file: string, args: string[]): Promise<void> =>
  new Promise((resolve, reject) =>
    execFile(file, args, { timeout: 180_000 }, (e) => (e ? reject(e) : resolve())),
  )

const probe: Probe = (file) =>
  new Promise((resolve) =>
    execFile(ffprobePath ?? '', probeArgs(file), { timeout: 30_000 }, (_e, out) =>
      resolve(parseProbe(out)),
    ),
  )

real('an own voice added through the service, then spoken with the real engine', () => {
  it('adds Kore.wav as My voice and speaks two short lines in it', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-own-real-'))
    try {
      const pickedCopy = join(dir, 'My clip.wav')
      // Kore.wav is 1.7 s and own voices need 5 to 30 s, so the picked file is Kore.wav played 4 times in a row.
      await run(ffmpegPath ?? '', ['-y', '-stream_loop', '3', '-i', picked, pickedCopy])
      const store = createLibraryStore({
        root: join(dir, 'libraries'),
        trashRoot: join(dir, 'trash'),
      })
      const own = createOwnVoices({
        store,
        probe,
        ffmpeg: async () => ffmpegPath,
        run,
        pickFile: async () => pickedCopy,
      })
      const addStart = Date.now()
      const added = await own.add({ path: pickedCopy, name: 'Test voice', rightsConfirmed: true })
      const addSeconds = (Date.now() - addStart) / 1000
      const entry = await store.get('voices', added.id)
      expect(entry).toBeDefined()
      const stored = store.filePath('voices', entry!)
      const storedWav = readWav(await readFile(stored))
      expect(storedWav.seconds).toBeGreaterThanOrEqual(5)

      const started = Date.now()
      const out = await speakCloned(
        {
          lines: [
            { text: 'Welcome back to the show.', pause: 'beat' },
            { text: 'Today we look at three ideas.' },
          ],
          voice: { reference: stored },
          workDir: join(dir, 'work'),
          takes: 2,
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
      console.info(
        `own voice: add ${String(addSeconds)} s (stored ${String(storedWav.seconds)} s), speak ` +
          `${String((Date.now() - started) / 1000)} s wall, narration ${String(out.seconds)} s, ` +
          `sentences ${JSON.stringify(out.sentences)}`,
      )
      expect(wav.seconds).toBeCloseTo(out.seconds, 2)
      expect(out.sentences).toHaveLength(2)
      expect(out.seconds).toBeGreaterThan(1.5)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})
