import { mkdtemp, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, extname, isAbsolute, join } from 'node:path'
import { MAX_RECORDING_BYTES } from '@shared/voices'
import type { VoiceUpload } from '@shared/voices'
import type { OwnRecord, OwnStore } from './own-store'

export type Probe = (file: string) => Promise<{ seconds: number; hasAudio: boolean }>

export const OWN_EXTENSIONS = ['wav', 'mp3', 'm4a']
export const MIN_SECONDS = 5
export const MAX_SECONDS = 30
/** A 30 s clip is a few MB; anything this big is not a voice clip. */
export const MAX_OWN_BYTES = 50 * 1024 * 1024
const ISSUED_MS = 30 * 60_000

type Code = 'rights' | 'type' | 'short' | 'long' | 'audio' | 'tools' | 'missing' | 'path' | 'big'

/** A refusal with a plain sentence for the user and a code for tests and callers. */
export class OwnVoiceError extends Error {
  constructor(
    readonly code: Code,
    message: string,
  ) {
    super(message)
  }
}

type Deps = {
  store: OwnStore
  probe: Probe
  ffmpeg: () => Promise<string | undefined>
  run: (file: string, args: string[]) => Promise<void>
  /** The native open dialog; undefined when cancelled. */
  pickFile: () => Promise<string | undefined>
  now?: () => Date
}

/** A wav file starts with RIFF....WAVE. */
const isWav = (b: Uint8Array): boolean =>
  b.byteLength >= 44 &&
  String.fromCharCode(...b.subarray(0, 4)) === 'RIFF' &&
  String.fromCharCode(...b.subarray(8, 12)) === 'WAVE'

const view = (e: OwnRecord): VoiceUpload => ({
  id: e.id,
  name: e.name,
  seconds: e.seconds,
  createdAt: e.createdAt,
})

/** The user's own voices: validated, converted to a mono 24 kHz wav copy, kept in the voices library (spec 038). */
export function createOwnVoices(deps: Deps) {
  const { store } = deps
  const own = async (id: string): Promise<OwnRecord> => {
    const entry = await store.get(id)
    if (!entry) throw new OwnVoiceError('missing', 'That voice is not here.')
    return entry
  }
  /** Paths the open dialog returned in this run; `add` accepts only these, so the renderer cannot name any file. */
  const issued = new Map<string, number>()
  const isIssued = (path: string): boolean => {
    const at = issued.get(path)
    return at !== undefined && Date.now() - at < ISSUED_MS
  }
  const pick = async (): Promise<string | undefined> => {
    const path = await deps.pickFile()
    if (path && isAbsolute(path)) issued.set(path, Date.now())
    return path
  }
  const addPath = async (input: {
    path: string
    name?: string | undefined
    rightsConfirmed: boolean
  }): Promise<VoiceUpload> => {
    if (input.rightsConfirmed !== true)
      throw new OwnVoiceError('rights', 'Please confirm you have the right to use this voice.')
    if (!OWN_EXTENSIONS.includes(extname(input.path).slice(1).toLowerCase()))
      throw new OwnVoiceError('type', 'Use a wav, mp3 or m4a file.')
    const size = await stat(input.path).then(
      (s) => (s.isFile() ? s.size : Number.POSITIVE_INFINITY),
      () => undefined,
    )
    if (size === undefined) throw new OwnVoiceError('missing', 'That file is not here any more.')
    if (size > MAX_OWN_BYTES)
      throw new OwnVoiceError('big', 'This file is too big for a voice clip.')
    const probed = await deps.probe(input.path)
    if (!probed.hasAudio) throw new OwnVoiceError('audio', 'This file has no sound in it.')
    if (probed.seconds < MIN_SECONDS)
      throw new OwnVoiceError('short', 'This clip is too short. Use 5 to 30 seconds of speech.')
    if (probed.seconds > MAX_SECONDS)
      throw new OwnVoiceError('long', 'This clip is too long. Use 5 to 30 seconds of speech.')
    const ffmpeg = await deps.ffmpeg()
    if (!ffmpeg) throw new OwnVoiceError('tools', 'Set up the render tools first.')
    const work = await mkdtemp(join(tmpdir(), 'mw-own-'))
    try {
      const out = join(work, 'voice.wav')
      await deps
        .run(ffmpeg, ['-y', '-i', `file:${input.path}`, '-vn', '-ac', '1', '-ar', '24000', out])
        .catch(() => {
          throw new OwnVoiceError('audio', 'This file could not be read as sound.')
        })
      const name = input.name?.trim() || basename(input.path, extname(input.path)).trim()
      return view(
        await store.add({
          source: out,
          name: name.slice(0, 60) || 'My voice',
          seconds: probed.seconds,
          createdAt: (deps.now?.() ?? new Date()).toISOString(),
          rightsConfirmedAt: (deps.now?.() ?? new Date()).toISOString(),
        }),
      )
    } finally {
      await rm(work, { recursive: true, force: true })
    }
  }
  const add: typeof addPath = async (input) => {
    if (!isAbsolute(input.path) || !isIssued(input.path))
      throw new OwnVoiceError('path', 'Choose the file again with the Choose file button.')
    const added = await addPath(input)
    issued.delete(input.path)
    return added
  }
  return {
    pick,
    list: async (): Promise<VoiceUpload[]> => (await store.list()).map(view),
    add,
    addRecording: async (input: {
      data: Uint8Array
      name?: string | undefined
      rightsConfirmed: boolean
    }): Promise<VoiceUpload> => {
      if (input.rightsConfirmed !== true)
        throw new OwnVoiceError('rights', 'Please confirm you have the right to use this voice.')
      if (input.data.byteLength > MAX_RECORDING_BYTES)
        throw new OwnVoiceError(
          'long',
          'This recording is too long. Use 5 to 30 seconds of speech.',
        )
      if (!isWav(input.data)) throw new OwnVoiceError('type', 'This recording could not be read.')
      const work = await mkdtemp(join(tmpdir(), 'mw-rec-'))
      try {
        const path = join(work, 'recording.wav')
        await writeFile(path, input.data)
        return await addPath({
          path,
          name: input.name?.trim() || 'My recording',
          rightsConfirmed: true,
        })
      } finally {
        await rm(work, { recursive: true, force: true })
      }
    },
    rename: async (id: string, name: string): Promise<VoiceUpload> => {
      await own(id)
      return view((await store.rename(id, name)) ?? (await own(id)))
    },
    remove: async (id: string): Promise<void> => {
      await own(id)
      await store.remove(id)
    },
  }
}

export type OwnVoices = ReturnType<typeof createOwnVoices>
