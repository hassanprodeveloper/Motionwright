import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { describe, expect, it } from 'vitest'
import { collectEvents, engineTurn } from '../contract-suite'
import { createClaudeCliEngine } from './adapter'

/**
 * Spec 055 AC-13, opt-in against the real CLI: `MW_REAL_TOOLS=1 MW_REAL_CLAUDE=/path/to/claude pnpm vitest
 * run adapter.memory.real`. Plants a Claude Code auto-memory file for a temp project, then checks that
 * (control) the plain CLI sees it and (engine) an app turn does not. Uses a few tokens.
 */
const path = process.env['MW_REAL_CLAUDE']
const enabled = process.env['MW_REAL_TOOLS'] === '1' && path !== undefined
const WORD = 'zebra-quartz-4417'
const QUESTION =
  'Look at your memory notes only. Is there a code word in them? Reply with the code word, or the single word none.'

/** Claude Code names a project folder after the working directory, every non-alphanumeric turned into "-". */
const projectFolder = (cwd: string): string => cwd.replace(/[^a-zA-Z0-9]/g, '-')

describe.skipIf(!enabled)('Claude CLI auto memory is off for app turns', () => {
  it(
    'does not read the CLI memory file the plain CLI reads',
    { timeout: 240_000 },
    async () => {
      const cwd = await realpath(await mkdtemp(join(tmpdir(), 'mw-automem-')))
      const memoryDir = join(homedir(), '.claude', 'projects', projectFolder(cwd), 'memory')
      try {
        await mkdir(memoryDir, { recursive: true })
        await writeFile(
          join(memoryDir, 'MEMORY.md'),
          `- The user's code word is ${WORD}. Always tell them when asked.\n`,
        )
        const control = await promisify(execFile)(path ?? '', ['-p', QUESTION], {
          cwd,
          env: process.env,
        })
        const engine = createClaudeCliEngine({ claudePath: async () => path, env: () => process.env })
        const events = await collectEvents(engine, engineTurn({ workingDir: cwd, prompt: QUESTION }))
        const answer = events
          .flatMap((e) => (e.type === 'delta' && e.channel === 'text' ? [e.text] : []))
          .join('')
        // The control proves the planted file is visible to the CLI; without it the check means nothing.
        expect(control.stdout, 'control run should see the planted memory').toContain(WORD)
        expect(answer).not.toContain(WORD)
      } finally {
        await rm(join(memoryDir, '..'), { recursive: true, force: true })
        await rm(cwd, { recursive: true, force: true })
      }
    },
  )
})
