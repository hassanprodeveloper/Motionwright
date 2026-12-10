import { isOwnVoice } from '@shared/library'
import type { LibraryEntry, LibraryName, LibraryView } from '@shared/library'
import type { createImporter } from './import'
import type { LibraryStore } from './store'

type Deps = {
  store: LibraryStore
  importer: Pick<ReturnType<typeof createImporter>, 'run'>
  /** Voice and music settings of every generation, to warn before delete. */
  settingsInUse: () => Promise<{ voice: string | null; music: string | null }[]>
}

export type LibraryService = ReturnType<typeof createLibraryService>

/** Settings that name this entry: a recording or an own voice (ids are unique across both). */
const settingKeys = (library: LibraryName, id: string): string[] =>
  library === 'voices' ? [`rec:${id}`, `own:${id}`] : [`track:${id}`]

/** What the renderer can do with the two libraries; every call is validated by the IPC contract. */
export function createLibraryService({ store, importer, settingsInUse }: Deps) {
  return {
    /** Narration recordings and tracks; the user's own voices are listed by the voices service. */
    list: async (library: LibraryName): Promise<LibraryView> => ({
      entries: (await store.list(library)).filter((e) => !isOwnVoice(e)),
    }),
    import: (library: LibraryName): Promise<LibraryEntry | null> => importer.run(library),
    rename: (library: LibraryName, id: string, name: string): Promise<LibraryEntry> =>
      store.rename(library, id, name),
    usage: async (library: LibraryName, id: string): Promise<{ count: number }> => {
      const keys = settingKeys(library, id)
      const all = await settingsInUse()
      return {
        count: all.filter((s) => keys.includes((library === 'voices' ? s.voice : s.music) ?? ''))
          .length,
      }
    },
    remove: (library: LibraryName, id: string): Promise<void> => store.remove(library, id),
    previewUrl: async (library: LibraryName, id: string): Promise<string | null> => {
      const entry = await store.get(library, id)
      return entry ? `app-media://library/${library}/${id}/${encodeURIComponent(entry.file)}` : null
    },
  }
}
