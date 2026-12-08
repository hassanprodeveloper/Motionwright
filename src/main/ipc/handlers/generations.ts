import { DESTINATIONS } from '@shared/generation'
import type { GenerationStore } from '../../generations/store'
import type { IpcHandlers } from '../register'

export const generationHandlers = (
  store: GenerationStore,
): Pick<IpcHandlers, 'generations:create' | 'generations:list' | 'generations:get'> => ({
  'generations:create': ({ kind, destination, title }) =>
    store.create({
      kind,
      destination,
      title: title ?? DESTINATIONS.find((d) => d.id === destination)?.label ?? 'New generation',
    }),
  'generations:list': () => store.list(),
  'generations:get': async ({ id }) => (await store.get(id)) ?? null,
})
