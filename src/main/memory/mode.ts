import type { MemoryMode } from '@shared/memory'
import type { SessionState } from '@shared/sessions'

/** The mode a session runs with: the app setting, forced to `off` by "Don't use memory in this chat" (AC-11, AC-12). */
export const effectiveMode = (
  setting: MemoryMode,
  state: Pick<SessionState, 'memoryOff'>,
): MemoryMode => (state.memoryOff ? 'off' : setting)

const HANDLE = /^[0-9a-f]{8}$/i

/** Finds a memory by full id or by the 8-character handle shown in the bearings. */
export const resolveMemoryId = (
  idOrHandle: string,
  ids: readonly string[],
): string | undefined => {
  if (ids.includes(idOrHandle)) return idOrHandle
  if (!HANDLE.test(idOrHandle)) return undefined
  const hits = ids.filter((id) => id.startsWith(idOrHandle.toLowerCase()))
  return hits.length === 1 ? hits[0] : undefined
}
