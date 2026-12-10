import { access, chmod, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { collectEvents, engineTurn, runEngineContract } from '../contract-suite'
import { createClaudeCliEngine } from './adapter'
import type { ClaudeCliDeps } from './adapter'

const posix = process.platform === 'win32' ? describe.skip : describe
const ASSISTANT = `echo '{"type":"assistant","message":{"id":"m1","content":[{"type":"text","text":"Hello"}]}}'`
const LIMITS = `echo '{"type":"rate_limit_event","rate_limit_info":{"unifiedWindows":{"seven_day":{"utilization":0.2,"resetsAt":9}}}}'`
const RESULT_OK = `echo '{"type":"result","is_error":false,"result":"Hello","session_id":"sess-9","usage":{"input_tokens":7,"output_tokens":2}}'`
/** Copies the files named by --mcp-config and --append-system-prompt-file into $LOG. */
const RECORD = `for a in "$@"; do echo "$a" >> "$LOG/argv.txt"; done
while [ $# -gt 0 ]; do case "$1" in --mcp-config) cp "$2" "$LOG/mcp.json"; echo "$2" > "$LOG/mcp-path.txt";; --append-system-prompt-file) cp "$2" "$LOG/system.md";; esac; shift; done
pwd > "$LOG/pwd.txt"; cat > "$LOG/stdin.txt"; env > "$LOG/env.txt"`

let dir: string
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-claude-'))
})

async function fakeClaude(name: string, body: string): Promise<string> {
  const file = join(dir, name)
  await writeFile(file, `#!/bin/sh\nLOG="${dir}"\n${body}\n`)
  await chmod(file, 0o755)
  return file
}

const engineFor = (bin: string | undefined, more: Partial<ClaudeCliDeps> = {}) =>
  createClaudeCliEngine({
    claudePath: async () => bin,
    env: () => ({ PATH: process.env['PATH'], KEEP_ME: '1' }),
    home: dir,
    ...more,
  })

posix('Claude CLI engine with a fake claude', () => {
  it('AC-7 streams text then done with the engine session id and usage', async () => {
    const bin = await fakeClaude('ok', `cat >/dev/null\n${ASSISTANT}\n${RESULT_OK}`)
    const events = await collectEvents(engineFor(bin), engineTurn())
    expect(
      events
        .filter((e) => e.type === 'delta')
        .map((e) => (e.type === 'delta' ? e.text : ''))
        .join(''),
    ).toBe('Hello')
    expect(events.at(-1)).toEqual({
      type: 'done',
      engineSessionId: 'sess-9',
      usage: { inputTokens: 7, outputTokens: 2 },
    })
  })

  it('AC-8 runs in the session folder with the locked-down argv, mcp config, exact system prompt and stdin', async () => {
    const bin = await fakeClaude('rec', `${RECORD}\n${RESULT_OK}`)
    const work = await mkdtemp(join(tmpdir(), 'mw-session-'))
    const systemPrompt = 'Rules line 1\nRules line 2 — ünïcode\n'
    await collectEvents(
      engineFor(bin),
      engineTurn({
        workingDir: work,
        systemPrompt,
        bearings: 'Brief: logo',
        prompt: 'make it calm',
      }),
    )
    const argv = (await readFile(join(dir, 'argv.txt'), 'utf8')).split('\n')
    expect(argv[argv.indexOf('--allowedTools') + 1]).toBe('mcp__motionwright__studio_ask')
    expect(argv[argv.indexOf('--tools') + 1]).toBe('')
    expect(await readFile(join(dir, 'system.md'), 'utf8')).toBe(systemPrompt)
    expect(JSON.parse(await readFile(join(dir, 'mcp.json'), 'utf8'))).toMatchObject({
      mcpServers: { motionwright: { type: 'http', headers: { Authorization: 'Bearer t' } } },
    })
    expect(await readFile(join(dir, 'pwd.txt'), 'utf8')).toContain('mw-session-')
    const stdin = await readFile(join(dir, 'stdin.txt'), 'utf8')
    expect(stdin).toContain('<session_bearings>')
    expect(stdin).toContain('make it calm')
  })

  it('AC-8 removes the per-turn temp files after the turn', async () => {
    const bin = await fakeClaude('rec2', `${RECORD}\n${RESULT_OK}`)
    await collectEvents(engineFor(bin), engineTurn())
    const path = (await readFile(join(dir, 'mcp-path.txt'), 'utf8')).trim()
    await expect(access(path)).rejects.toThrow()
  })

  it('AC-8 gives the child only the given env plus CLAUDE_CODE_DISABLE_CLAUDE_MDS', async () => {
    process.env['ANTHROPIC_API_KEY'] = 'secret'
    const bin = await fakeClaude('env', `${RECORD}\n${RESULT_OK}`)
    await collectEvents(engineFor(bin), engineTurn())
    delete process.env['ANTHROPIC_API_KEY']
    const env = await readFile(join(dir, 'env.txt'), 'utf8')
    expect(env).toContain('KEEP_ME=1')
    expect(env).toContain('CLAUDE_CODE_DISABLE_CLAUDE_MDS=1')
    expect(env).not.toContain('ANTHROPIC_API_KEY')
  })

  it('AC-1 resumes the given engine session', async () => {
    const bin = await fakeClaude('resume', `${RECORD}\n${RESULT_OK}`)
    await writeFile(join(dir, 'argv.txt'), '')
    await collectEvents(engineFor(bin), engineTurn({ engineSessionId: 'abc' }))
    const argv = (await readFile(join(dir, 'argv.txt'), 'utf8')).split('\n')
    expect(argv[argv.indexOf('--resume') + 1]).toBe('abc')
  })

  it('AC-7 reports a lost engine session', async () => {
    const bin = await fakeClaude(
      'lost',
      `cat >/dev/null\necho '{"type":"result","is_error":true,"errors":["No conversation found with session ID: abc"]}'\nexit 1`,
    )
    expect((await collectEvents(engineFor(bin), engineTurn())).at(-1)).toMatchObject({
      type: 'error',
      code: 'session-lost',
    })
  })

  it('AC-7 reports a crash without a result as failed, home folder redacted', async () => {
    const bin = await fakeClaude('crash', `cat >/dev/null\necho "boom in ${'$'}LOG/x" >&2\nexit 2`)
    const last = (await collectEvents(engineFor(bin), engineTurn())).at(-1)
    expect(last).toMatchObject({ type: 'error', code: 'failed' })
    expect(JSON.stringify(last)).toContain('boom in ~/x')
  })

  it('AC-9 is not-ready when there is no claude', async () => {
    expect((await collectEvents(engineFor(undefined), engineTurn())).at(-1)).toMatchObject({
      type: 'error',
      code: 'not-ready',
    })
  })

  it('AC-9 passes reported rate-limit windows to onLimits', async () => {
    const onLimits = vi.fn()
    const bin = await fakeClaude('limits', `cat >/dev/null\n${LIMITS}\n${RESULT_OK}`)
    await collectEvents(engineFor(bin, { onLimits }), engineTurn())
    expect(onLimits).toHaveBeenCalledWith([{ id: 'seven_day', utilization: 0.2, resetsAt: 9 }])
  })

  it('AC-9 reports its capabilities', () => {
    expect(engineFor('/x').capabilities).toMatchObject({
      id: 'claude-cli',
      resume: true,
      images: true,
    })
  })
})

posix('Engine contract: Claude CLI (fake claude)', () => {
  runEngineContract('claude-cli', {
    normal: () => engineFor(join(dir, 'ok')),
    hanging: () => engineFor(join(dir, 'hang')),
  })
  beforeAll(async () => {
    await fakeClaude('ok', `cat >/dev/null\n${ASSISTANT}\n${RESULT_OK}`)
    await fakeClaude('hang', 'cat >/dev/null\nsleep 30')
  })
})
