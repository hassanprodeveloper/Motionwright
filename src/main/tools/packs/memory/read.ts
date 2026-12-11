import { z } from 'zod'
import { ToolManifest } from '@shared/tools/manifest'
import { effectiveMode, resolveMemoryId } from '../../../memory/mode'
import { defineTool } from '../../types'
import type { MemoryDeps } from './deps'

export const MemoryReadInput = z.object({
  /** Id (or 8-character handle) from the <memory> block. */
  id: z.string().min(8).max(36),
})

export const memoryReadManifest = ToolManifest.parse({
  name: 'memory_read',
  pack: 'memory',
  version: '1.0.0',
  label: 'Reading a memory',
  summary: 'Read the full text of one memory by id; the <memory> block shows only the first line.',
  description:
    'Returns the full body of one memory by the id (or 8-character handle) shown in the <memory> block. Call it before updating a memory so you keep its details, or when a first line is not enough.',
  keywords: ['memory', 'read', 'recall', 'what do you remember', 'details'],
  examples: ['what do you remember about my channel?', 'show me the full memory about my voice'],
  core: true,
  risk: 'local',
})

export const createMemoryRead = (deps: MemoryDeps) =>
  defineTool({
    manifest: memoryReadManifest,
    input: MemoryReadInput,
    run: async ({ id: given }, ctx) => {
      if (effectiveMode(deps.mode(), ctx.session.state) === 'off')
        return { status: 'error', error: 'Memory is off.' }
      const id = resolveMemoryId(
        given,
        (await deps.store.list()).memories.map((m) => m.id),
      )
      const memory = id ? await deps.store.get(id) : undefined
      if (!memory)
        return {
          status: 'error',
          error: `There is no memory with id ${given}.`,
          fix: 'Use an id from the <memory> block.',
        }
      return {
        status: 'ok',
        summary: `${memory.kind} · ${memory.title}\n${memory.body}`,
        handles: [],
      }
    },
  })
