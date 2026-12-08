import type { DestinationPreset } from '@shared/presets/schema'
import type { GenerationStore } from '../generations/store'
import { readPreset } from './snapshot'

/** The preset a generation was made with (its own snapshot), or undefined when the generation does not exist. */
export async function presetFor(
  store: Pick<GenerationStore, 'get' | 'folder'>,
  id: string,
): Promise<DestinationPreset | undefined> {
  const g = await store.get(id)
  return g ? readPreset(store.folder(id), g.destination) : undefined
}
