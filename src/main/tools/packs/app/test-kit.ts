import type { ChatBlock } from '@shared/chat-blocks'
import type { ToolOutcome } from '@shared/tools/manifest'
import type { ToolDefinition } from '../../types'
import { fakeCtx } from '../studio/fakes'
import type { FakeCtx } from '../studio/fakes'
import { createConfirmer } from './confirmer'
import { createConfirmStore } from './confirm'
import { createAppPack } from './index'
import type { ActionLogEntry, AppPorts } from './types'

/** Test helpers for the app pack (spec 056). Not shipped code. */
export async function appKit(blocks: ChatBlock[] = [], answers: Record<string, unknown> = {}) {
  const ctx: FakeCtx = await fakeCtx()
  ctx.blocks.push(...blocks)
  const calls: { channel: string; input: unknown }[] = []
  const logs: ActionLogEntry[] = []
  const navigated: unknown[] = []
  let clock = 1000
  const ports: AppPorts = {
    invoke: async (channel, input) => {
      calls.push({ channel, input })
      const answer = answers[channel]
      if (answer instanceof Error) throw answer
      return answer
    },
    navigate: (t) => navigated.push(t),
    chat: {
      read: async () => ({ blocks: ctx.blocks, lastSeq: 0 }),
      patch: async (_s, id, patch) => {
        await ctx.patchBlock(id, patch)
        return { type: 'patch' } as never
      },
    },
    log: async (e) => void logs.push(e),
    now: () => clock,
  }
  const store = createConfirmStore(() => clock)
  const pack = createAppPack(ports, store)
  const tool = (name: string): ToolDefinition => {
    const t = pack.tools.find((x) => x.manifest.name === name)
    if (!t) throw new Error(`no tool ${name}`)
    return t
  }
  const call = (name: string, action: string, args?: unknown): Promise<ToolOutcome> => {
    const t = tool(name)
    return t.run(t.input.parse({ action, args }), ctx)
  }
  const card = () => ctx.blocks.findLast((b) => b.type === 'confirm')
  return {
    ctx,
    calls,
    logs,
    navigated,
    call,
    card,
    store,
    confirm: createConfirmer(store, ports),
    advance: (ms: number) => void (clock += ms),
  }
}
