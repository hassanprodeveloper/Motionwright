import { PRESET_VOICES } from '@shared/library'
import type { LibraryEntry, LibraryName, LibraryView } from '@shared/library'
import type { createImporter } from './import'
import type { LibraryStore } from './store'

type Deps = {
  store: LibraryStore
  importer: Pick<ReturnType<typeof createImporter>, 'run'>
  /** Voice and music settings of every generation, to warn before delete. */
  settingsInUse: () => Promise<{ voice: string | null; music: string | null }[]>
  /** True when the Kokoro modules are installed and healthy. */
  presetsReady: () => Promise<boolean>
}

export type LibraryService = ReturnType<typeof createLibraryService>

const settingKey = (library: LibraryName, id: string): string =>
  library === 'voices' ? `rec:${id}` : `track:${id}`

/** What the renderer can do with the two libraries; every call is validated by the IPC contract. */
export function createLibraryService({ store, importer, settingsInUse, presetsReady }: Deps) {
  return {
    list: async (library: LibraryName): Promise<LibraryView> => ({
      entries: await store.list(library),
      presets: library === 'voices' && (await presetsReady()) ? [...PRESET_VOICES] : [],
    }),
    import: (library: LibraryName): Promise<LibraryEntry | null> => importer.run(library),
    rename: (library: LibraryName, id: string, name: string): Promise<LibraryEntry> =>
      store.rename(library, id, name),
    usage: async (library: LibraryName, id: string): Promise<{ count: number }> => {
      const key = settingKey(library, id)
      const all = await settingsInUse()
      return { count: all.filter((s) => (library === 'voices' ? s.voice : s.music) === key).length }
    },
    remove: (library: LibraryName, id: string): Promise<void> => store.remove(library, id),
    previewUrl: async (library: LibraryName, id: string): Promise<string | null> => {
      const entry = await store.get(library, id)
      return entry ? `app-media://library/${library}/${id}/${encodeURIComponent(entry.file)}` : null
    },
  }
}
