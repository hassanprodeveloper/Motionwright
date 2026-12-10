import { join } from 'node:path'
import { app } from 'electron'
import { presetFor } from '../presets/of-generation'
import type { AudioWiring } from '../chat/types'
import type { GenerationStore } from '../generations/store'
import { voiceEntries } from '../library/choices'
import type { LibraryStore } from '../library/store'
import { installedSamples } from '../voices/installed'
import type { VersionStore } from '../versions/store'
import { installedFfmpeg, runTool } from './sample-wire'
import type { SampleSpeaker } from './sample-speaker'
import { createSynthMusic } from './synth-music'
import { createVoiceJobs } from './voice-jobs'
import { createAudioTools } from './tools'
import type { Transcriber } from './transcriber-port'

/** What the speech modules provide; undefined until the module is installed and healthy. */
export type Speech = {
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
  const jobs = createVoiceJobs()
  return {
    jobs,
    choices: async () => ({
      samples: await installedSamples(toolsDir),
      ...(await voiceEntries(deps.library)),
      tracks: await deps.library.list('music'),
    }),
    tools: (id, live) =>
      createAudioTools({
        id,
        store: deps.generations,
        compositionDir: () => deps.versions.compositionDir(id),
        library: deps.library,
        transcriber: deps.speech.transcriber,
        music: createSynthMusic(),
        ffmpeg,
        run: runTool,
        sample: deps.sample,
        signal: live?.signal,
        onProgress: live?.onProgress,
        jobs,
        portrait: async () => {
          const canvas = (await presetFor(deps.generations, id))?.canvas
          return canvas !== undefined && canvas.height > canvas.width
        },
      }),
  }
}
