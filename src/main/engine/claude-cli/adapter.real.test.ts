import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { collectEvents, engineTurn } from '../contract-suite'
import { createClaudeCliEngine } from './adapter'

/**
 * Manual check against the real CLI: `MW_REAL_CLAUDE=/path/to/claude pnpm vitest run adapter.real`.
 * Uses a few tokens. Tool calls over MCP are checked in Phase 2 with the real tool server (W2).
 */
const path = process.env['MW_REAL_CLAUDE']

describe.skipIf(!path)('Claude CLI engine with the real claude', () => {
  it(
    'streams an answer, then continues the same engine session',
    { timeout: 180_000 },
    async () => {
      const engine = createClaudeCliEngine({ claudePath: async () => path, env: () => process.env })
      const workingDir = await mkdtemp(join(tmpdir(), 'mw-real-'))
      const first = await collectEvents(
        engine,
        engineTurn({ workingDir, prompt: 'Remember the word "teal". Reply with one word: ok.' }),
      )
      const done = first.at(-1)
      expect(done).toMatchObject({ type: 'done', engineSessionId: expect.any(String) })
      const id = done?.type === 'done' ? done.engineSessionId : undefined
      const second = await collectEvents(
        engine,
        engineTurn({
          workingDir,
          engineSessionId: id,
          prompt: 'Which word did I ask you to remember?',
        }),
      )
      const text = second.flatMap((e) =>
        e.type === 'delta' && e.channel === 'text' ? [e.text] : [],
      )
      expect(text.join('').toLowerCase()).toContain('teal')
    },
  )
})
