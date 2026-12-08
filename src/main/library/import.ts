import { basename, extname } from 'node:path'
import type { LibraryEntry, LibraryName } from '@shared/library'
import type { Probe } from './probe'
import type { LibraryStore } from './store'

const EXTENSIONS = ['.mp3', '.wav', '.m4a', '.ogg', '.flac']
const MAX_BYTES = 200 * 1024 * 1024
const MAX_MINUTES: Record<LibraryName, number> = { voices: 15, music: 20 }

type Deps = {
  store: LibraryStore
  /** The native open dialog, shown by main. Undefined when the user cancels. */
  pickFile: (library: LibraryName) => Promise<string | undefined>
  probe: Probe
  sizeOf: (file: string) => Promise<number>
}

export const IMPORT_EXTENSIONS = EXTENSIONS.map((e) => e.slice(1))

/** Validates and copies a user-chosen audio file into a library. Rejections carry a plain reason. */
export function createImporter(deps: Deps) {
  return {
    run: async (library: LibraryName): Promise<LibraryEntry | null> => {
      const file = await deps.pickFile(library)
      if (!file) return null
      if (!EXTENSIONS.includes(extname(file).toLowerCase()))
        throw new Error('This file type is not supported. Use mp3, wav, m4a, ogg or flac.')
      if ((await deps.sizeOf(file)) > MAX_BYTES) throw new Error('This file is larger than 200 MB.')
      const probed = await deps.probe(file)
      if (!probed.hasAudio) throw new Error('This file has no audio in it.')
      const limit = MAX_MINUTES[library]
      if (probed.seconds > limit * 60)
        throw new Error(
          `This ${library === 'voices' ? 'narration' : 'track'} is longer than ${String(limit)} minutes.`,
        )
      const name = basename(file, extname(file)).trim().slice(0, 60) || 'Untitled'
      return deps.store.add(library, { source: file, name, seconds: Math.max(probed.seconds, 0.1) })
    },
  }
}
