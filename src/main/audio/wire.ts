import { join } from 'node:path'
import { app } from 'electron'
import { PRESET_VOICES } from '@shared/library'
import { presetFor } from '../presets/of-generation'
import type { AudioWiring } from '../chat/types'
import type { GenerationStore } from '../generations/store'
import type { LibraryStore } from '../library/store'
import { installedSamples } from '../voices/installed'
import type { VersionStore } from '../versions/store'
import { installedFfmpeg, runTool } from './sample-wire'
import type { SampleSpeaker } from './sample-speaker'
import { createSynthMusic } from './synth-music'
import { createAudioTools } from './tools'
import type { Transcriber } from './transcriber-port'
import type { Voice } from './voice-port'

/** What the speech modules provide; each is undefined until its module is installed and healthy. */
export type Speech = {
  voice: () => Promise<Voice | undefined>
  transcriber: () => Promise<Transcriber | undefined>
}

/** Real-process wiring of the audio tools, with the ffmpeg the setup page installed. */
export function createRealAudio(deps: {
  library: LibraryStore
  generations: GenerationStore
  versions: VersionStore
  speech: Speech
  sample: SampleSpeaker
}): AudioWiring {
  const toolsDir = join(app.getPath('userData'), 'tools')
  const ffmpeg = (): Promise<string | undefined> => installedFfmpeg(toolsDir)
  return {
    choices: async () => ({
      presets: (await deps.speech.voice()) ? [...PRESET_VOICES] : [],
      samples: await installedSamples(toolsDir),
      recordings: await deps.library.list('voices'),
      tracks: await deps.library.list('music'),
    }),
    tools: (id, live) =>
      createAudioTools({
        id,
        store: deps.generations,
        compositionDir: () => deps.versions.compositionDir(id),
        library: deps.library,
        voice: deps.speech.voice,
        transcriber: deps.speech.transcriber,
        music: createSynthMusic(),
        ffmpeg,
        run: runTool,
        sample: deps.sample,
        signal: live?.signal,
        onProgress: live?.onProgress,
        portrait: async () => {
          const canvas = (await presetFor(deps.generations, id))?.canvas
          return canvas !== undefined && canvas.height > canvas.width
        },
      }),
  }
}
