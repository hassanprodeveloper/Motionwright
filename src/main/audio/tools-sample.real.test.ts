import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { createRun } from '../claude/probe'
import { createGenerationStore } from '../generations/store'
import { createLibraryStore } from '../library/store'
import { createVersionStore } from '../versions/store'
import { VOICE_PACK_BIN, samplePath, voicePackDir } from '../voices/pack'
import { createChatterbox } from './chatterbox'
import { createFakeMusic } from './fake-music'
import { createFakeTranscriber } from './fake-speech'
import { createSampleSpeaker } from './sample-speaker'
import { createAudioTools } from './tools'
import { enginePaths } from './voice-engine-paths'

vi.setConfig({ testTimeout: 1_800_000 })

/**
 * make_voiceover on a sample voice with the real voice engine and a real ffmpeg (ADR 0017). Opt in with MW_REAL_SPEECH=1,
 * MW_VOICE_ENGINE_DIR (an installed engine folder, never the user's own tools folder) and MW_FFMPEG. Slow on the CPU.
 */
const moduleDir = process.env['MW_REAL_SPEECH'] ? process.env['MW_VOICE_ENGINE_DIR'] : undefined
const ffmpeg = process.env['MW_FFMPEG']
const paths = moduleDir ? enginePaths(moduleDir) : undefined
const zephyr = join(import.meta.dirname, '..', '..', '..', 'assets', 'voices', 'Zephyr.wav')
const real =
  paths && existsSync(paths.python) && existsSync(zephyr) && ffmpeg ? describe : describe.skip

const run = (file: string, args: string[]): Promise<void> =>
  new Promise((resolve, reject) =>
    execFile(file, args, { timeout: 180_000 }, (e) => (e ? reject(e) : resolve())),
  )

real('make_voiceover with a sample voice and the real engine', () => {
  it('speaks, transcribes, mixes and reports progress', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-sample-real-'))
    try {
      await mkdir(voicePackDir(dir), { recursive: true })
      await writeFile(join(voicePackDir(dir), VOICE_PACK_BIN), 'x')
      const file = samplePath(dir, 'zephyr') ?? ''
      await mkdir(dirname(file), { recursive: true })
      await copyFile(zephyr, file)
      const generations = createGenerationStore(join(dir, 'g'))
      const id = (
        await generations.create({ kind: 'video', destination: 'youtube-video', title: 'T' })
      ).id
      await generations.writeSettings(id, {
        ...(await generations.readSettings(id)),
        voice: 'sample:zephyr',
        music: null,
      })
      const labels: string[] = []
      const port = createChatterbox({
        engine: async () => paths,
        script: join(import.meta.dirname, 'sidecar', 'chatterbox.py'),
        run: createRun(180_000),
        device: 'cpu',
      })
      const tools = createAudioTools({
        id,
        store: generations,
        compositionDir: () => createVersionStore(generations.folder).compositionDir(id),
        library: createLibraryStore({ root: join(dir, 'lib'), trashRoot: join(dir, 'trash') }),
        voice: async () => undefined,
        transcriber: async () =>
          createFakeTranscriber('welcome back to the show today we look at three ideas'),
        music: createFakeMusic(),
        ffmpeg: async () => ffmpeg,
        run,
        portrait: async () => false,
        sample: createSampleSpeaker({ toolsDir: dir, port, ffmpeg: async () => ffmpeg, run }),
        onProgress: (l) => labels.push(l),
      })
      const started = Date.now()
      const r = await tools.call('make_voiceover', {
        lines: [
          { text: 'Welcome back to the show.', pause: 'beat' },
          { text: 'Today we look at three ideas.' },
        ],
      })
      await writeFile(
        process.env['MW_REAL_LOG'] ?? join(dir, 'log.json'),
        JSON.stringify({ seconds: (Date.now() - started) / 1000, result: r, labels }, null, 1),
      )
      expect(r.ok).toBe(true)
      expect(labels.length).toBeGreaterThan(3)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})
