import { createHash } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import type { JobRunContext } from '../../types'
import { alignScript, anchorToSentences } from './align'
import { chunkTimeoutMs } from './chunks'
import type { Chunk } from './chunks'
import { pauseSeconds } from './live/delivery'
import { SidecarTimeout } from './live/sidecar'
import type { SpeakProgress } from './clone/eta'
import type { Transcriber, Voice } from './ports'
import { Sentence, Word } from './schemas'

/** Spec 054: one spoken part of a long voiceover, saved so a retried job skips it. */

const Checkpoint = z.object({
  hash: z.string(),
  seconds: z.number().positive(),
  sentences: z.array(Sentence),
  words: z.array(Word).nullable(),
})

export type Part = {
  file: string
  seconds: number
  sentences: Sentence[]
  /** Word times inside the part; null when no transcriber is installed. */
  words: Word[] | null
  /** Silence kept after this part when it is joined with the next. */
  gap: number
}

const sha = (v: unknown): string => createHash('sha256').update(JSON.stringify(v)).digest('hex')

/** Folder for the checkpoints of one voiceover: keyed by what is said, so a retry (new job id) finds it. */
export async function checkpointDir(
  ctx: JobRunContext,
  p: { text: string; voice: string; speed: number; key?: string },
): Promise<string> {
  const dir = join(
    ctx.sessionDir,
    'tmp',
    `voiceover-${sha([p.text, p.voice, p.speed, p.key ?? '']).slice(0, 16)}`,
  )
  await mkdir(dir, { recursive: true })
  return dir
}

const readCheckpoint = async (json: string, hash: string) => {
  try {
    const c = Checkpoint.parse(JSON.parse(await readFile(json, 'utf8')))
    return c.hash === hash ? c : undefined
  } catch {
    return undefined
  }
}

export type PartJob = {
  chunk: Chunk
  total: number
  dir: string
  voiceId: string
  /** The voice's reference audio and the engine version (`Voice.fingerprint`): a change makes a new checkpoint. */
  voiceKey?: string
  speed: number
  voice: Voice
  transcriber: Transcriber | undefined
  signal: AbortSignal
  onSpeak?: ((p: SpeakProgress) => void) | undefined
}

/** Speaks (and transcribes) one chunk, or reuses its checkpoint when the hash of text + voice + speed matches. */
export async function speakPart(j: PartJob): Promise<Part> {
  const { chunk, dir } = j
  const name = `chunk-${String(chunk.index + 1)}`
  const [wav, json] = [join(dir, `${name}.wav`), join(dir, `${name}.json`)]
  const text = chunk.pieces.map((p) => p.text).join(' ')
  const hash = sha([
    text,
    j.voiceId,
    j.voiceKey ?? '',
    j.speed,
    chunk.pieces.map((p) => [p.delivery, p.pause]),
  ])
  const last = chunk.pieces.at(-1)
  const gap = last ? pauseSeconds(last) : 0
  const opts = { signal: j.signal, timeoutMs: chunkTimeoutMs(chunk, j.speed) }
  const slow = (e: unknown): Error =>
    e instanceof SidecarTimeout
      ? new Error(`Part ${String(chunk.index + 1)} of ${String(j.total)} took too long.`)
      : e instanceof Error
        ? e
        : new Error(String(e))
  let saved = await readCheckpoint(json, hash)
  if (saved) {
    try {
      await readFile(wav)
    } catch {
      saved = undefined
    }
  }
  try {
    if (!saved) {
      const spoken = await j.voice.speak({
        text,
        lines: chunk.pieces,
        voiceId: j.voiceId,
        speed: j.speed,
        outFile: `${wav}.part`,
        onSpeak: j.onSpeak,
        ...opts,
      })
      await rename(spoken.file, wav)
      saved = {
        hash,
        seconds: spoken.seconds,
        sentences: spoken.sentences,
        words: null,
      }
    }
    if (j.transcriber && !saved.words) {
      const heard = await j.transcriber.transcribe(wav, opts)
      const merged = saved.sentences.map((s) => s.text).join(' ')
      saved = { ...saved, words: alignScript(anchorToSentences(heard, saved.sentences), merged) }
    }
  } catch (e) {
    throw slow(e)
  }
  await writeFile(`${json}.part`, JSON.stringify(saved), 'utf8')
  await rename(`${json}.part`, json)
  return { file: wav, seconds: saved.seconds, sentences: saved.sentences, words: saved.words, gap }
}
