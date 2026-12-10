import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { Sentence, Word } from '@shared/audio'

const State = z.object({
  narration: z
    .object({
      file: z.string(),
      seconds: z.number(),
      sentences: z.array(Sentence),
      /** Word times for captions; empty when none could be found. */
      words: z.array(Word),
    })
    .optional(),
  music: z.object({ file: z.string(), seconds: z.number() }).optional(),
})
export type AudioState = z.infer<typeof State>

export type AudioWork = {
  /** Absolute path of a file in the work folder. */
  path: (name: string) => string
  ensure: () => Promise<void>
  load: () => Promise<AudioState>
  save: (patch: Partial<AudioState>) => Promise<AudioState>
  /** Removes sentence clips, stems and state once the video is rendered. */
  clean: () => Promise<void>
}

/** Saves of one folder run one after another, across instances: a background voiceover and make_music both save (spec 047). */
const saving = new Map<string, Promise<unknown>>()

/** `<generation>/audio-work/`: intermediate narration, music and a small state file, outside the composition. */
export function createAudioWork(dir: string): AudioWork {
  const file = join(dir, 'state.json')
  const load = async (): Promise<AudioState> => {
    try {
      return State.parse(JSON.parse(await readFile(file, 'utf8')))
    } catch {
      return {}
    }
  }
  return {
    path: (name) => join(dir, name),
    ensure: async () => void (await mkdir(dir, { recursive: true })),
    load,
    save: (patch) => {
      const run = async (): Promise<AudioState> => {
        const next = { ...(await load()), ...patch }
        await mkdir(dir, { recursive: true })
        await writeFile(file, JSON.stringify(next, null, 2))
        return next
      }
      const turn = (saving.get(dir) ?? Promise.resolve()).then(run, run)
      saving.set(
        dir,
        turn.catch(() => undefined),
      )
      return turn
    },
    clean: () => rm(dir, { recursive: true, force: true }),
  }
}
