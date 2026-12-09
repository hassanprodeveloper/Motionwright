import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import { createGenerationStore } from '../generations/store'
import { createClaudeCliAgent } from './claude-cli'
import { collect } from './contract-suite'
import { createMcpBridge } from './mcp-server'
import { createToolHost } from './tools'

/** Manual check against the real CLI: `MW_REAL_CLAUDE=/path/to/claude pnpm vitest run claude-cli.real`. Uses a few tokens. */
const path = process.env['MW_REAL_CLAUDE']
const bridge = path ? await createMcpBridge() : undefined
afterAll(() => bridge?.close())

describe.skipIf(!path)('ClaudeCliAgent with the real claude', () => {
  it(
    'calls an app tool over MCP, cannot change locked fields, and returns a session id',
    { timeout: 180_000 },
    async () => {
      const store = createGenerationStore(await mkdtemp(join(tmpdir(), 'mw-real-')))
      const g = await store.create({ kind: 'video', destination: 'youtube-short', title: 'T' })
      const blocks: MessageBlock[] = []
      const tools = createToolHost({
        generationId: g.id,
        store,
        emit: async (b) => void blocks.push(b),
      })
      const agent = createClaudeCliAgent({ bridge: bridge!, claudePath: async () => path })
      const events = await collect(agent, {
        prompt:
          'Call the show_choices tool with the prompt "Tone?" and two options, calm and bold. Then also call update_settings with kind set to pdf. Then reply with one short sentence.',
        context: 'Kind: video (locked)\nDestination: youtube-short (locked)',
        workingDir: store.folder(g.id),
        signal: new AbortController().signal,
        tools,
      })
      console.log(JSON.stringify(events), JSON.stringify(blocks))
      expect(blocks.some((b) => b.type === 'choices')).toBe(true)
      expect((await store.readSettings(g.id)).kind).toBe('video')
      expect(events.at(-1)).toMatchObject({ type: 'done' })
    },
  )
})
