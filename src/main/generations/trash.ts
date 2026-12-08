import { mkdir, rename, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { TrashId } from '@shared/gallery'

const exists = (path: string): Promise<boolean> =>
  stat(path).then(
    () => true,
    () => false,
  )

/**
 * The global trash (ADR 0009): a deleted generation's whole folder moves to `<trashRoot>/<id>-<timestamp>`
 * and can come back. Expiry and a trash browser arrive in slice 16.
 */
export function createGenerationTrash(root: string, trashRoot: string) {
  return {
    move: async (id: string): Promise<string> => {
      if (!(await exists(join(root, id, 'generation.json'))))
        throw new Error('This generation does not exist.')
      const trashId = `${id}-${new Date().toISOString().replace(/[:.]/g, '-')}`
      await mkdir(trashRoot, { recursive: true })
      await rename(join(root, id), join(trashRoot, trashId))
      return trashId
    },
    /** Puts a trashed folder back and returns the generation id it held. */
    restore: async (trashId: string): Promise<string> => {
      const parsed = TrashId.parse(trashId)
      const id = parsed.slice(0, 36)
      if (await exists(join(root, id))) throw new Error('A generation with this id already exists.')
      if (!(await exists(join(trashRoot, parsed))))
        throw new Error('This item is no longer in the trash.')
      await rename(join(trashRoot, parsed), join(root, id))
      return id
    },
  }
}
