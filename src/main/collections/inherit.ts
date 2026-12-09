import type { Collection } from '@shared/collection'
import type { GenerationSettings } from '@shared/generation'
import { writeNotice } from './notice'

type Deps = {
  generations: {
    folder: (id: string) => string
    readSettings: (id: string) => Promise<GenerationSettings>
    writeSettings: (id: string, settings: GenerationSettings) => Promise<void>
  }
  brand: {
    kits: () => Promise<readonly { id: string }[]>
    attach: (generationId: string, kitId: string | null) => Promise<void>
  }
  briefs: { apply: (id: string, markdown: string) => Promise<string[]> }
}

/**
 * Gives a new item the collection's brand kit and design brief as its own copy (spec 015, decision 3).
 * A kit that was deleted or a brief that no longer parses is skipped; the notices say so, once, in the chat.
 */
export async function inheritCollection(
  { generations, brand, briefs }: Deps,
  generationId: string,
  collection: Collection,
): Promise<string[]> {
  const notices: string[] = []
  if (collection.brandKitId) {
    const exists = (await brand.kits()).some((k) => k.id === collection.brandKitId)
    if (exists) {
      const current = await generations.readSettings(generationId)
      await generations.writeSettings(generationId, {
        ...current,
        brandKitId: collection.brandKitId,
      })
      await brand.attach(generationId, collection.brandKitId)
    } else
      notices.push(
        `The brand kit of the collection "${collection.name}" no longer exists, so this item starts without one.`,
      )
  }
  if (collection.designBrief) {
    try {
      await briefs.apply(generationId, collection.designBrief)
    } catch (error) {
      const why = error instanceof Error ? error.message : 'It could not be read.'
      notices.push(
        `The design brief of the collection "${collection.name}" could not be applied, so this item starts without it. ${why}`,
      )
    }
  }
  if (notices.length) await writeNotice(generations.folder(generationId), notices)
  return notices
}
