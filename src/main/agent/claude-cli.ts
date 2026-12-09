import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import type { UsageWindow } from '@shared/claude'
import { childEnv } from '../claude/probe'
import { buildArgv } from './claude-argv'
import { createPartialParser } from './claude-stream-partial'
import type { McpBridge } from './mcp-server'
import { MCP_SERVER_NAME } from './mcp-server'
import type { Agent, AgentEvent, AgentTurn } from './port'
import { BRAND_KIT_PROMPT } from './brand-kit-prompt'
import { SYSTEM_PROMPT } from './system-prompt'

type Deps = {
  bridge: McpBridge
  /** Path of the user's `claude`, or undefined when it is not ready. */
  claudePath: () => Promise<string | undefined>
  /** Called with the limit windows the CLI reports during a turn. */
  onLimits?: (windows: UsageWindow[]) => void
}

const redact = (text: string): string =>
  text
    .split(homedir())
    .join('~')
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '<email>')

const userMessage = (turn: AgentTurn): string => {
  const tag = turn.scope === 'brand-kit' ? 'draft_state' : 'generation_state'
  const parts = [`<${tag}>\n${turn.context}\n</${tag}>`]
  if (turn.transcript)
    parts.push(`<earlier_conversation>\n${turn.transcript}\n</earlier_conversation>`)
  parts.push(turn.prompt)
  return parts.join('\n\n')
}

/** Maps a failed result onto an error code the chat can act on. */
export function classifyFailure(message: string): Extract<AgentEvent, { type: 'error' }> {
  if (/no conversation found/i.test(message))
    return { type: 'error', message, code: 'session-lost' }
  if (/usage limit|rate limit|limit reached|limit will reset/i.test(message))
    return {
      type: 'error',
      message: 'You have reached your Claude usage limit. Try again later.',
      code: 'limit',
    }
  if (/not logged in|please run .*login|authenticat|invalid api key/i.test(message))
    return {
      type: 'error',
      message: 'Claude is not signed in. Open the Claude status page to sign in.',
      code: 'not-ready',
    }
  return { type: 'error', message: message || 'Claude stopped without an answer.', code: 'failed' }
}

/** The Agent capability on top of the user's own `claude` CLI (ADR 0004, 0011). */
export function createClaudeCliAgent({ bridge, claudePath, onLimits }: Deps): Agent {
  return {
    async *runTurn(turn) {
      const bin = await claudePath()
      if (!bin)
        return yield {
          type: 'error',
          message: 'Claude is not installed or not signed in.',
          code: 'not-ready',
        }
      if (turn.signal.aborted)
        return yield { type: 'error', message: 'Cancelled', code: 'cancelled' }

      const { url, token, unregister } = bridge.register(turn.tools, turn.scope)
      const tmp = await mkdtemp(join(tmpdir(), 'mw-turn-'))
      try {
        const mcpConfigPath = join(tmp, 'mcp.json')
        const systemPromptPath = join(tmp, 'system.md')
        await writeFile(
          mcpConfigPath,
          JSON.stringify({
            mcpServers: {
              [MCP_SERVER_NAME]: {
                type: 'http',
                url,
                headers: { Authorization: `Bearer ${token}` },
              },
            },
          }),
        )
        await writeFile(
          systemPromptPath,
          turn.scope === 'brand-kit' ? BRAND_KIT_PROMPT : SYSTEM_PROMPT,
        )
        const newSessionId = randomUUID()
        const child = spawn(
          bin,
          buildArgv({ sessionId: turn.sessionId, newSessionId, mcpConfigPath, systemPromptPath }),
          {
            cwd: turn.workingDir,
            // The user's own CLAUDE.md files must not steer the agent; settings are off via --setting-sources.
            env: { ...childEnv(), CLAUDE_CODE_DISABLE_CLAUDE_MDS: '1' },
            stdio: ['pipe', 'pipe', 'pipe'],
            windowsHide: true,
          },
        )
        const lines = createInterface({ input: child.stdout })
        const kill = (): void => {
          lines.close()
          child.kill()
          child.stdout.destroy() // do not wait for grandchildren that keep the pipes open
          child.stderr.destroy()
        }
        turn.signal.addEventListener('abort', kill, { once: true })
        let stderr = ''
        child.stderr.on('data', (d: Buffer) => (stderr = (stderr + d.toString()).slice(-2000)))
        const exited = new Promise<number | null>((resolve) => child.on('close', resolve))
        child.on('error', () => undefined)
        child.stdin.on('error', () => undefined)
        child.stdin.end(
          `${JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: userMessage(turn) }] } })}\n`,
        )

        let result: { isError: boolean; message: string; sessionId?: string } | undefined
        const parse = createPartialParser()
        for await (const line of lines)
          for (const e of parse(line)) {
            if (e.kind === 'text') yield { type: 'text', text: e.text }
            else if (e.kind === 'limits') onLimits?.(e.windows)
            else if (e.kind === 'result') result = e
            else if (e.kind === 'delta') yield { ...e, type: 'delta' }
            else if (e.kind === 'block-end') yield { type: 'block-end', key: e.key }
            else if (e.kind === 'tool-start') yield { ...e, type: 'tool-start' }
            else if (e.kind === 'tool-input') yield { ...e, type: 'tool-input' }
            else if (e.kind === 'tool-result') yield { ...e, type: 'tool-result' }
            else yield { type: 'retry', attempt: e.attempt, max: e.max }
          }
        const code = turn.signal.aborted ? null : await exited
        turn.signal.removeEventListener('abort', kill)

        if (turn.signal.aborted)
          return yield { type: 'error', message: 'Cancelled', code: 'cancelled' }
        if (result?.isError) return yield classifyFailure(result.message)
        if (result)
          return yield {
            type: 'done',
            sessionId: result.sessionId ?? turn.sessionId ?? newSessionId,
          }
        yield {
          type: 'error',
          message:
            redact(stderr.trim()) || `Claude exited with code ${String(code)} without an answer.`,
          code: 'failed',
        }
      } finally {
        unregister()
        await rm(tmp, { recursive: true, force: true })
      }
    },
  }
}
