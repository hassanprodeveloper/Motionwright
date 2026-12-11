import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { ToolManifest } from '@shared/tools/manifest'
import { defineTool } from '../../types'
import type { ToolDefinition } from '../../types'
import type { ConfirmStore } from './confirm'
import { readOutsideContent } from './outside'
import { parseArgs, perform } from './perform'
import { tierOf } from './tiers'
import type { AppPorts, ToolSpec } from './types'
import { compact } from './util'

export const CONFIRM_STOP =
  'A confirmation card is shown. Stop here: nothing has been done yet, and only the user can approve it. Do not ask again or repeat the call.'

const ToolInput = (actions: string[]) =>
  z.object({
    action: z.enum(actions as [string, ...string[]]),
    args: z.record(z.string(), z.unknown()).optional(),
  })

export const manifestOf = (s: ToolSpec) =>
  ToolManifest.parse({
    name: s.name,
    pack: 'app',
    version: '1.0.0',
    label: s.label,
    summary: s.summary,
    description: s.description,
    keywords: s.keywords,
    examples: s.examples,
    core: false,
    risk: 'local',
  })

/** One `app_*` tool: safe actions run now, confirm actions show a card and wait for the click (AC-2, AC-3). */
export function createAppTool(s: ToolSpec, ports: AppPorts, store: ConfirmStore): ToolDefinition {
  return defineTool({
    manifest: manifestOf(s),
    input: ToolInput(Object.keys(s.actions)),
    run: async ({ action, args }, ctx) => {
      const def = s.actions[action]
      if (!def)
        return {
          status: 'error',
          error: `Unknown action "${action}".`,
          fix: `Use one of: ${Object.keys(s.actions).join(', ')}.`,
        }
      const parsed = parseArgs(def, args ?? {})
      if (!parsed.ok)
        return {
          status: 'error',
          error: `Bad args for ${action}: ${parsed.error}`,
          fix: 'Check the hint in the tool description.',
        }
      const who = { sessionId: ctx.session.id, tool: s.name, action }
      if (tierOf(def, parsed.input) === 'safe') {
        const done = await perform(def, parsed.input, { actor: 'agent', ...who }, ports)
        if (!done.ok)
          return { status: 'error', error: done.error, fix: 'Tell the user what went wrong.' }
        return {
          status: 'ok',
          summary: `${done.summary}: done.`,
          handles: [],
          ...(done.data === undefined ? {} : { detail: compact(done.data) }),
        }
      }
      const blockId = randomUUID()
      const outside = readOutsideContent((await ports.chat.read(ctx.session.id)).blocks)
      const description = await Promise.resolve(def.say(parsed.input, ports.invoke))
      const token = store.issue({ ...who, blockId, input: parsed.input })
      await ctx.emit({
        type: 'confirm',
        at: ports.now(),
        id: blockId,
        title: `Confirm: ${action.replaceAll('_', ' ')}`,
        description,
        token,
        state: 'pending',
        ...(outside ? { outsideContent: true } : {}),
      })
      return { status: 'needs-input', summary: CONFIRM_STOP }
    },
  })
}
