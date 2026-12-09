import { PRESETS, presetOf } from '@shared/presets'
import type { GenerationStore } from '../../generations/store'
import { readPreset } from '../../presets/snapshot'
import type { IpcHandlers } from '../register'

export const presetHandlers = (
  store: Pick<GenerationStore, 'folder'>,
): Pick<IpcHandlers, 'presets:list' | 'presets:get'> => ({
  'presets:list': () => [...PRESETS],
  'presets:get': ({ destination, generationId }) =>
    generationId ? readPreset(store.folder(generationId), destination) : presetOf(destination),
})
