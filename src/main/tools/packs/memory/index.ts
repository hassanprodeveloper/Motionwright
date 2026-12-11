import { PackManifest } from '@shared/tools/manifest'
import type { PackDefinition } from '../../types'
import { liveMemoryDeps } from './deps'
import type { MemoryDeps } from './deps'
import { createMemoryForget } from './forget'
import { createMemoryRead } from './read'
import { createMemorySave } from './save'

export type { MemoryDeps, MemoryEvent } from './deps'

export const memoryManifest = PackManifest.parse({
  id: 'memory',
  title: 'Memory',
  summary: 'What the agent remembers about the user across chats: save, read and forget.',
  tier: 'free',
  version: '1.0.0',
})

const SKILL =
  'The memory tools are core: always listed. The <memory> block in the bearings lists what you remember, one line each with an 8-character id. Save with memory_save, change one by passing its id, remove with memory_forget, read the full text with memory_read.'

/** The memory pack (spec 055). All three tools are core; they are hidden when memory is off. */
export const createMemoryPack = (deps: MemoryDeps): PackDefinition => ({
  manifest: memoryManifest,
  skill: SKILL,
  tools: [createMemorySave(deps), createMemoryForget(deps), createMemoryRead(deps)],
})

export const pack: PackDefinition = createMemoryPack(liveMemoryDeps)
