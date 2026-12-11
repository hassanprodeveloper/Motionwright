import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { collectEvents, engineTurn, runEngineContract } from '../contract-suite'
import { ASSISTANT, createClaudeRig, RECORD, RESULT_OK } from './test-claude'
import type { ClaudeRig } from './test-claude'

const posix = process.platform === 'win32' ? describe.skip : describe
let rig: ClaudeRig
beforeAll(async () => {
  rig = await createClaudeRig()
  await rig.fakeClaude('ok', `cat >/dev/null\n${ASSISTANT}\n${RESULT_OK}`)
  await rig.fakeClaude('hang', 'cat >/dev/null\nsleep 30')
  await rig.fakeClaude('rec', `${RECORD}\n${RESULT_OK}`)
})

async function argvOf(turn: Parameters<typeof engineTurn>[0]): Promise<string[]> {
  await writeFile(join(rig.dir, 'argv.txt'), '')
  await collectEvents(rig.engineFor(join(rig.dir, 'rec')), engineTurn(turn))
  return (await readFile(join(rig.dir, 'argv.txt'), 'utf8')).split('\n')
}
const after = (a: string[], flag: string): string | undefined => a[a.indexOf(flag) + 1]

posix('Claude CLI engine session ids', () => {
  it('AC-1 resumes the given engine session with --resume', async () => {
    const argv = await argvOf({ engineSessionId: 'abc' })
    expect(after(argv, '--resume')).toBe('abc')
    expect(argv).not.toContain('--session-id')
  })

  it('AC-1 starts the harness-chosen session with --session-id', async () => {
    const argv = await argvOf({ newEngineSessionId: 'chosen-1' })
    expect(after(argv, '--session-id')).toBe('chosen-1')
    expect(argv).not.toContain('--resume')
  })

  it('AC-1 resumes when both ids are given, never passing both flags', async () => {
    const argv = await argvOf({ engineSessionId: 'abc', newEngineSessionId: 'chosen-1' })
    expect(after(argv, '--resume')).toBe('abc')
    expect(argv).not.toContain('--session-id')
  })

  it('AC-1 makes its own id when the harness gives none', async () => {
    const argv = await argvOf({})
    expect(after(argv, '--session-id')).toMatch(/\S+/)
  })
})

posix('Engine contract: Claude CLI (fake claude)', () => {
  runEngineContract('claude-cli', {
    normal: () => rig.engineFor(join(rig.dir, 'ok')),
    hanging: () => rig.engineFor(join(rig.dir, 'hang')),
  })
})
