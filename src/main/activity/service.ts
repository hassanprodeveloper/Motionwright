import type { ActivityRun } from '@shared/activity'
import type { GenerationStore } from '../generations/store'
import { deriveRuns, newestFirst } from './derive'

/** Read-only scan of every generation's saved chat. Nothing is written or queued here. */
export function createActivityService(store: Pick<GenerationStore, 'list' | 'readChat'>) {
  return {
    list: async (): Promise<ActivityRun[]> => {
      const generations = await store.list()
      const perGeneration = await Promise.all(
        generations.map(async (g) => {
          try {
            return deriveRuns(g, await store.readChat(g.id))
          } catch {
            return [] // an unreadable chat must not hide the other generations
          }
        }),
      )
      return newestFirst(perGeneration.flat())
    },
  }
}
export type ActivityService = ReturnType<typeof createActivityService>
