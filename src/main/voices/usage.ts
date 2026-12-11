import { ownVoiceRef } from '@shared/voices'
import type { BrandKit } from '@shared/brand-kit'

type Kits = {
  list: () => Promise<{ id: string }[]>
  get: (id: string) => Promise<BrandKit | undefined>
}

/** Where an own voice is the narrator: the brand kits that name it. (Chats take their voice from the kit.) */
export const createVoiceUsage =
  (kits: Kits) =>
  async (id: string): Promise<string[]> => {
    const ref = ownVoiceRef(id)
    const found: string[] = []
    for (const { id: kitId } of await kits.list()) {
      const kit = await kits.get(kitId)
      if (kit?.voice?.kind === 'element' && kit.voice.ref.id === ref)
        found.push(`brand kit "${kit.name}"`)
    }
    return found
  }
