import type { BrandChat } from '../brand-session/chat'
import type { ChatService } from './types'

/**
 * One chat service for every session id (spec 012): ids of brand kit sessions go to the brand chat, all
 * others to the generation chat, which behaves exactly as before. Ids are unique uuids, so there is no
 * overlap. `cancel` reaches both because stopping an idle chat does nothing.
 */
export function scopedChat(
  generation: ChatService,
  brand: BrandChat,
  isBrandSession: (id: string) => Promise<boolean>,
): ChatService {
  const pick = async (id: string): Promise<BrandChat> =>
    (await isBrandSession(id)) ? brand : generation
  return {
    ...generation,
    open: async (id) => (await pick(id)).open(id),
    history: async (id) => (await pick(id)).history(id),
    send: async (id, message, mode) => (await pick(id)).send(id, message, mode),
    retry: async (id) => (await pick(id)).retry(id),
    cancelQueued: (id, queuedId) => {
      generation.cancelQueued(id, queuedId)
      brand.cancelQueued(id, queuedId)
    },
    cancel: (id) => {
      generation.cancel(id)
      brand.cancel(id)
    },
    isBusy: (id) => generation.isBusy(id) || brand.isBusy(id),
  }
}
