import { randomUUID } from 'node:crypto'
import type { Version } from '@shared/version'
import type { GenerationStore } from '../generations/store'
import type { VersionStore } from '../versions/store'
import type { ChatLog } from './log'

type Deps = {
  store: GenerationStore
  versions: VersionStore
  log: Pick<ChatLog, 'add' | 'patch'>
  /** True while an agent turn or a render runs for this generation. */
  isBusy: (id: string) => boolean
}

/**
 * Roll back (ADR 0010): version `to` becomes current, newer versions go to the trash, result blocks of the
 * removed versions are marked, and a note records it. The CLI session is dropped so the agent starts from
 * the restored composition instead of its memory of the removed one.
 */
export function createRollback({ store, versions, log, isBusy }: Deps) {
  return async function rollback(id: string, to: string): Promise<Version[]> {
    if (isBusy(id)) throw new Error('Wait for the current work to finish before rolling back.')
    const removed = await versions.rollback({ generationId: id, to })
    for (const b of await store.readChat(id))
      if (b.type === 'result' && removed.includes(b.versionId))
        await log.patch(id, b.id, { removed: true })
    await store.saveSessionId(id, undefined)
    await store.appendDecision(id, `Rolled back to ${to}; removed ${removed.join(', ')}`)
    await log.add(id, {
      type: 'version-note',
      id: randomUUID(),
      text: `Rolled back to ${to}. Removed ${[...removed].reverse().join(', ')} (moved to the trash).`,
    })
    return versions.list(id)
  }
}
