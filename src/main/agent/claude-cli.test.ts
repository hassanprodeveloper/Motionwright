import { chmod, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { classifyFailure, createClaudeCliAgent } from './claude-cli'
import { collect, runAgentContract, turn } from './contract-suite'
import { createMcpBridge } from './mcp-server'
import type { McpBridge } from './mcp-server'

const posix = process.platform === 'win32' ? describe.skip : describe
const ASSISTANT = `echo '{"type":"assistant","message":{"content":[{"type":"text","text":"Hello"}]}}'`
const RESULT_OK = `echo '{"type":"result","subtype":"success","is_error":false,"result":"Hello","session_id":"sess-9"}'`
let dir: string
let bridge: McpBridge
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-cli-'))
  bridge = await createMcpBridge()
  await fakeClaude('ok', `cat >/dev/null\n${ASSISTANT}\n${RESULT_OK}`)
  await fakeClaude('hang', 'cat >/dev/null\nsleep 30')
})
afterAll(() => bridge.close())

async function fakeClaude(name: string, body: string): Promise<string> {
  const file = join(dir, name)
  await writeFile(file, `#!/bin/sh\n${body}\n`)
  await chmod(file, 0o755)
  return file
}

const agentFor = (path: string | undefined) =>
  createClaudeCliAgent({ bridge, claudePath: async () => path })

posix('ClaudeCliAgent with a fake claude', () => {
  it('streams text then done with the session id', async () => {
    const bin = await fakeClaude('ok', `cat >/dev/null\n${ASSISTANT}\n${RESULT_OK}`)
    expect(await collect(agentFor(bin), turn())).toEqual([
      { type: 'text', text: 'Hello' },
      { type: 'done', sessionId: 'sess-9' },
    ])
  })

  it('passes the locked-down arguments, the state in the message and runs in the generation folder', async () => {
    const log = join(dir, 'log.txt')
    const bin = await fakeClaude(
      'rec',
      `echo "$@" > ${log}\npwd >> ${log}\ncat >> ${log}\n${RESULT_OK}`,
    )
    await collect(agentFor(bin), { ...turn(), workingDir: dir, prompt: 'make it calm' })
    const text = await readFile(log, 'utf8')
    expect(text).toContain('--tools  --permission-mode dontAsk')
    expect(text).toContain('--allowedTools mcp__motionwright__*')
    expect(text).toContain('<generation_state>')
    expect(text).toContain('Kind: video (locked)')
    expect(text).toContain('make it calm')
    expect(text).toMatch(/\n.*mw-cli-/)
  })

  it('resumes the given session', async () => {
    const log = join(dir, 'log2.txt')
    const bin = await fakeClaude('rec2', `echo "$@" > ${log}\ncat >/dev/null\n${RESULT_OK}`)
    await collect(agentFor(bin), { ...turn(), sessionId: 'abc' })
    expect(await readFile(log, 'utf8')).toContain('--resume abc')
  })

  it('reports a missing session so the chat can rebuild it', async () => {
    const bin = await fakeClaude(
      'lost',
      `cat >/dev/null\necho '{"type":"result","is_error":true,"errors":["No conversation found with session ID: abc"]}'\nexit 1`,
    )
    expect((await collect(agentFor(bin), turn())).at(-1)).toMatchObject({
      type: 'error',
      code: 'session-lost',
    })
  })

  it('reports a crash without output, with the home folder redacted', async () => {
    const bin = await fakeClaude('crash', `cat >/dev/null\necho "boom in $HOME" >&2\nexit 2`)
    const last = (await collect(agentFor(bin), turn())).at(-1)
    expect(last).toMatchObject({ type: 'error', code: 'failed' })
    expect(JSON.stringify(last)).toContain('~')
  })

  it('is not-ready when there is no claude', async () => {
    expect((await collect(agentFor(undefined), turn())).at(-1)).toMatchObject({ code: 'not-ready' })
  })

  it('strips API key variables from the child environment', async () => {
    process.env['ANTHROPIC_API_KEY'] = 'secret'
    const log = join(dir, 'env.txt')
    const bin = await fakeClaude('env', `cat >/dev/null\nenv > ${log}\n${RESULT_OK}`)
    await collect(agentFor(bin), turn())
    delete process.env['ANTHROPIC_API_KEY']
    const env = await readFile(log, 'utf8')
    expect(env).not.toContain('ANTHROPIC_API_KEY')
    expect(env).toContain('CLAUDE_CODE_DISABLE_CLAUDE_MDS=1')
  })
})

describe('classifyFailure', () => {
  it('recognises limits, sign-in problems and everything else', () => {
    expect(classifyFailure('Claude usage limit reached').code).toBe('limit')
    expect(classifyFailure('Not logged in · Please run /login').code).toBe('not-ready')
    expect(classifyFailure('weird').code).toBe('failed')
  })
})

posix('Agent contract: ClaudeCliAgent', () => {
  runAgentContract('ClaudeCliAgent (fake claude)', {
    normal: () => createClaudeCliAgent({ bridge, claudePath: async () => join(dir, 'ok') }),
    hanging: () => createClaudeCliAgent({ bridge, claudePath: async () => join(dir, 'hang') }),
  })
})
