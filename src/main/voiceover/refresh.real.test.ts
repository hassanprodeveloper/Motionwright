import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { homedir, tmpdir } from 'node:os'
import { mkdtemp } from 'node:fs/promises'
import { describe, it, vi } from 'vitest'
import { createFakeAgent } from '../agent/fake'
import { createFakeMusic } from '../audio/fake-music'
import { createSynthMusic } from '../audio/synth-music'
import { createKokoroVoice, createWhisperTranscriber, execWithInput } from '../audio/sidecar'
import { createChatService } from '../chat/service'
import { createGenerationStore } from '../generations/store'
import { createLibraryStore } from '../library/store'
import { createHyperframesRenderer } from '../render/hyperframes'
import { createRenderQueue } from '../render/queue'
import { createVersionStore } from '../versions/store'
import { createVoiceoverService } from './service'
import { createAudioTools } from '../audio/tools'

vi.setConfig({ testTimeout: 1_800_000 })

/**
 * Manual run on real generations (spec 021): `MW_REAL_REFRESH=<generations folder> pnpm vitest run refresh.real`.
 * Uses the modules the Setup page installed. Writes new versions into that folder, so point it at a copy first.
 */
const root = process.env['MW_REAL_REFRESH']
const tools = join(homedir(), 'Library', 'Application Support', 'Motionwright', 'tools')
const electron = join(
  import.meta.dirname,
  '../../../node_modules/electron/dist/Electron.app/Contents/MacOS/Electron',
)
const speechDeps = (modelDir: string) => ({
  python: async () => join(tools, 'speech-runtime/3.11.18.1/python/bin/python3'),
  script: join(import.meta.dirname, '../audio/sidecar/speech.py'),
  exec: execWithInput(),
  modelDir: async () => modelDir,
})
const run = (file: string, args: string[]): Promise<void> =>
  new Promise((resolve, reject) =>
    execFile(file, args, { windowsHide: true }, (e) => (e ? reject(e) : resolve())),
  )

describe.skipIf(!root)('refresh voiceover on real generations', () => {
  it('re-voices every eligible video into a new version', async () => {
    const generations = createGenerationStore(root ?? '')
    const versions = createVersionStore(generations.folder)
    const scratch = await mkdtemp(join(tmpdir(), 'mw-real-refresh-'))
    const library = createLibraryStore({
      root: join(scratch, 'lib'),
      trashRoot: join(scratch, 't'),
    })
    const voice = createKokoroVoice(speechDeps(join(tools, 'kokoro-voices/1.0.0')))
    const transcriber = createWhisperTranscriber(speechDeps(join(tools, 'whisper-small-en/1.0.0')))
    const renderer = createHyperframesRenderer({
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
    const chat = createChatService({
      store: generations,
      versions,
      agent: createFakeAgent([]),
      isReady: async () => true,
      emit: () => undefined,
      queue: createRenderQueue(renderer),
      audio: {
        choices: async () => ({ presets: [], samples: [], recordings: [], tracks: [] }),
        tools: (id) =>
          createAudioTools({
            id,
            store: generations,
            compositionDir: () => versions.compositionDir(id),
            library,
            voice: async () => voice,
            transcriber: async () => transcriber,
            music: process.env['MW_FAKE_MUSIC'] ? createFakeMusic() : createSynthMusic(),
            ffmpeg: async () => join(tools, 'ffmpeg/6.1.1/ffmpeg'),
            run,
            portrait: async () => false,
          }),
      },
    })
    const service = createVoiceoverService({
      generations,
      versions,
      refresh: chat.refreshVoiceover,
    })
    for (const video of await service.list()) {
      const outcome = video.eligible ? await service.refresh(video.id) : { skipped: video.reason }
      console.log(`RESULT ${video.id} ${video.title}: ${JSON.stringify(outcome)}`)
    }
  })
})
