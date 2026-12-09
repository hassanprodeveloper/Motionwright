import { randomUUID } from 'node:crypto'
import type { MessageBlock } from '@shared/blocks'
import { appliedNotice } from '../brief/apply'
import type { Builder } from '../build/builder'
import type { AudioChoices } from '../library/choices'
import { takeNotice } from '../collections/notice'
import { readPreset } from '../presets/snapshot'
import { startForm } from './start-form'
import type { Deps } from './types'

type OpenDeps = {
  store: Deps['store']
  brand: Deps['brand']
  choices: () => Promise<AudioChoices>
  add: (id: string, block: MessageBlock) => Promise<void>
  history: (id: string) => Promise<MessageBlock[]>
  /** Late-bound: the builder is created after the chat log it logs to. */
  builder: () => Pick<Builder, 'interrupt'>
  /** Marks voiceover blocks left running by a closed app (spec 047). */
  settleVoice?: (id: string, blocks: readonly MessageBlock[]) => Promise<void>
}

/**
 * Opens a chat: the first time it shows the start form and any notices, and every time it settles a
 * build that was interrupted. Two quick opens share one run.
 */
export function createOpener(deps: OpenDeps): (id: string) => Promise<MessageBlock[]> {
  const { store, brand, choices, add, history } = deps
  const opening = new Map<string, Promise<MessageBlock[]>>()
  const openOnce = async (id: string): Promise<MessageBlock[]> => {
    if ((await history(id)).length === 0) {
      const generation = await store.get(id)
      const preset = generation && (await readPreset(store.folder(id), generation.destination))
      await add(
        id,
        startForm(
          await choices(),
          (await brand?.kits()) ?? [],
          generation?.kind,
          preset,
          generation?.collectionId ? (await store.readSettings(id)).brandKitId : null,
        ),
      )
      const notice = await takeNotice(store.folder(id))
      const line =
        generation && (await appliedNotice(store.folder(id), await choices(), generation.kind))
      for (const text of [notice, line])
        if (text) await add(id, { type: 'text', id: randomUUID(), role: 'agent', text })
    }
    await deps.builder().interrupt(id, await history(id))
    await deps.settleVoice?.(id, await history(id))
    return history(id)
  }
  return (id) => {
    // Two quick opens (React strict mode, a double click) must not both see an empty chat.
    const pending = opening.get(id) ?? openOnce(id).finally(() => opening.delete(id))
    opening.set(id, pending)
    return pending
  }
}
