import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, extname, join } from 'node:path'
import { isOwnVoice } from '@shared/library'
import { MAX_RECORDING_BYTES } from '@shared/ipc/contract-voices'
import type { LibraryEntry } from '@shared/library'
import type { VoiceUpload } from '@shared/ipc/contract-voices'
import type { Probe } from '../library/probe'
import type { LibraryStore } from '../library/store'

export const OWN_EXTENSIONS = ['wav', 'mp3', 'm4a']
export const MIN_SECONDS = 5
export const MAX_SECONDS = 30

type Code = 'rights' | 'type' | 'short' | 'long' | 'audio' | 'tools' | 'missing'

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
  store: LibraryStore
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

const view = (e: LibraryEntry): VoiceUpload => ({
  id: e.id,
  name: e.name,
  seconds: e.seconds,
  createdAt: e.createdAt,
})

/** The user's own voices: validated, converted to a mono 24 kHz wav copy, kept in the voices library (spec 038). */
export function createOwnVoices(deps: Deps) {
  const { store } = deps
  const own = async (id: string): Promise<LibraryEntry> => {
    const entry = await store.get('voices', id)
    if (!entry || !isOwnVoice(entry)) throw new OwnVoiceError('missing', 'That voice is not here.')
    return entry
  }
  const add = async (input: {
    path: string
    name?: string | undefined
    rightsConfirmed: boolean
  }): Promise<VoiceUpload> => {
    if (input.rightsConfirmed !== true)
      throw new OwnVoiceError('rights', 'Please confirm you have the right to use this voice.')
    if (!OWN_EXTENSIONS.includes(extname(input.path).slice(1).toLowerCase()))
      throw new OwnVoiceError('type', 'Use a wav, mp3 or m4a file.')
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
        .run(ffmpeg, ['-y', '-i', input.path, '-vn', '-ac', '1', '-ar', '24000', out])
        .catch(() => {
          throw new OwnVoiceError('audio', 'This file could not be read as sound.')
        })
      const name = input.name?.trim() || basename(input.path, extname(input.path)).trim()
      return view(
        await store.add('voices', {
          source: out,
          fileName: 'voice.wav',
          name: name.slice(0, 60) || 'My voice',
          seconds: probed.seconds,
          kind: 'voice',
          rightsConfirmedAt: (deps.now?.() ?? new Date()).toISOString(),
        }),
      )
    } finally {
      await rm(work, { recursive: true, force: true })
    }
  }
  return {
    pick: deps.pickFile,
    list: async (): Promise<VoiceUpload[]> =>
      (await store.list('voices')).filter(isOwnVoice).map(view),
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
        return await add({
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
      return view(await store.rename('voices', id, name))
    },
    remove: async (id: string): Promise<void> => {
      await own(id)
      await store.remove('voices', id)
    },
  }
}

export type OwnVoices = ReturnType<typeof createOwnVoices>
