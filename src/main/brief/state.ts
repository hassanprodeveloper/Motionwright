import { readSnapshot } from '../brand/snapshot'
import type { GenerationStore } from '../generations/store'
import { readPreset } from '../presets/snapshot'
import { briefMarkdown } from './build'
import type { BriefState } from './build'
import { readDesignNotes } from './notes'

/** Reads a generation's saved state for the brief. A generation with no version yet still works. */
export async function loadBriefState(
  store: GenerationStore,
  id: string,
  appVersion: string,
  now: Date = new Date(),
): Promise<BriefState> {
  const generation = await store.get(id)
  if (!generation) throw new Error('This generation does not exist.')
  const folder = store.folder(id)
  return {
    generation,
    settings: await store.readSettings(id),
    kit: await readSnapshot(folder),
    preset: await readPreset(folder, generation.destination),
    notes: await readDesignNotes(folder),
    appVersion,
    now: now.toISOString().slice(0, 10),
  }
}

export async function buildBriefFor(
  store: GenerationStore,
  id: string,
  appVersion: string,
  now?: Date,
): Promise<string> {
  return briefMarkdown(await loadBriefState(store, id, appVersion, now))
}
