import type { BrandSessionService } from '../../brand-session/service'
import type { IpcHandlers } from '../register'

type SessionChannel = Extract<keyof IpcHandlers, `brandsession:${string}`>

export const brandSessionHandlers = (
  s: BrandSessionService,
): Pick<IpcHandlers, SessionChannel> => ({
  'brandsession:create': ({ kitId }) => s.create(kitId ?? null),
  'brandsession:list': () => s.list(),
  'brandsession:draft': ({ id }) => s.draft(id),
  'brandsession:uploadLogo': ({ id }) => s.uploadLogo(id),
  'brandsession:submitRaster': ({ id, candidateId, png }) => s.submitRaster(id, candidateId, png),
  'brandsession:pickCandidate': ({ id, candidateId }) => s.pickCandidate(id, candidateId),
  'brandsession:addFont': ({ id, name, data }) => s.addFont(id, name, data),
  'brandsession:edit': ({ id, patch }) => s.edit(id, patch),
  'brandsession:leave': ({ id }) => s.leave(id),
  'brandsession:discard': ({ id }) => s.discard(id),
})
