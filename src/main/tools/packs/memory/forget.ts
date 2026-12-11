import { z } from 'zod'
import { ToolManifest } from '@shared/tools/manifest'
import { effectiveMode, resolveMemoryId } from '../../../memory/mode'
import { readOutsideContent } from '../../outside-content'
import { defineTool } from '../../types'
import type { MemoryDeps } from './deps'
import { OUTSIDE_REFUSAL } from './save'

export const MemoryForgetInput = z.object({
  /** Id (or 8-character handle) from the <memory> block. */
  id: z.string().min(8).max(36),
})

export const memoryForgetManifest = ToolManifest.parse({
  name: 'memory_forget',
  pack: 'memory',
  version: '1.0.0',
  label: 'Forgetting',
  summary: 'Forget a memory about the user by id, when they ask or it is wrong or out of date.',
  description:
    'Deletes one memory by the id (or 8-character handle) shown in the <memory> block. Use when the user says "forget ...", when a memory is wrong or has been replaced by a newer one. The user sees a notice with Undo.',
  keywords: ['forget', 'delete', 'remove', 'memory', 'stop remembering', 'wrong'],
  examples: [
    'forget that I like red',
    'stop remembering my channel name',
    'delete the memory about my voice',
  ],
  core: true,
  risk: 'local',
})

export const createMemoryForget = (deps: MemoryDeps) =>
  defineTool({
    manifest: memoryForgetManifest,
    input: MemoryForgetInput,
    run: async ({ id: given }, ctx) => {
      const mode = effectiveMode(deps.mode(), ctx.session.state)
      if (mode !== 'on')
        return {
          status: 'error',
          error: mode === 'off' ? 'Memory is off.' : 'Memory is read-only: nothing was forgotten.',
        }
      if (readOutsideContent(await deps.chatBlocks(ctx.session.id))) return OUTSIDE_REFUSAL
      const id = resolveMemoryId(
        given,
        (await deps.store.list()).memories.map((m) => m.id),
      )
      const forgotten = id ? await deps.store.forget(id) : undefined
      if (!forgotten)
        return {
          status: 'error',
          error: `There is no memory with id ${given}.`,
          fix: 'Use an id from the <memory> block.',
        }
      await deps.announce?.(ctx, { action: 'forgot', memory: forgotten })
      return { status: 'ok', summary: `Forgot: ${forgotten.title}`, handles: [] }
    },
  })
