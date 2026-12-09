import { DESTINATIONS } from '@shared/generation'
import type { BriefService } from '../../brief/service'
import type { GenerationStore } from '../../generations/store'
import type { IpcHandlers } from '../register'

export const generationHandlers = (
  store: GenerationStore,
  briefs?: Pick<BriefService, 'check' | 'apply'>,
): Pick<IpcHandlers, 'generations:create' | 'generations:list' | 'generations:get'> => ({
  'generations:create': async ({ kind, destination, title, designBrief }) => {
    const brief = designBrief?.trim() ? designBrief : undefined
    if (brief) briefs?.check(brief) // refuses an invalid brief before anything is created
    const g = await store.create({
      kind,
      destination,
      title: title ?? DESTINATIONS.find((d) => d.id === destination)?.label ?? 'New generation',
    })
    if (brief) await briefs?.apply(g.id, brief)
    return g
  },
  'generations:list': () => store.list(),
  'generations:get': async ({ id }) => (await store.get(id)) ?? null,
})
