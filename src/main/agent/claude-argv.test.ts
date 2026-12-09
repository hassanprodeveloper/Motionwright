import { describe, expect, it } from 'vitest'
import { buildArgv } from './claude-argv'

const base = {
  newSessionId: 'new-id',
  mcpConfigPath: '/tmp/mcp.json',
  systemPromptPath: '/tmp/sys.md',
}

describe('buildArgv', () => {
  it('starts a new session with --session-id', () => {
    const a = buildArgv(base)
    expect(a).toContain('--session-id')
    expect(a[a.indexOf('--session-id') + 1]).toBe('new-id')
    expect(a).not.toContain('--resume')
  })
  it('continues an existing session with --resume', () => {
    const a = buildArgv({ ...base, sessionId: 'old-id' })
    expect(a[a.indexOf('--resume') + 1]).toBe('old-id')
    expect(a).not.toContain('--session-id')
  })
  it('turns every built-in tool off and allows only our MCP tools', () => {
    const a = buildArgv(base)
    expect(a[a.indexOf('--tools') + 1]).toBe('')
    expect(a[a.indexOf('--allowedTools') + 1]).toBe('mcp__motionwright__*')
    expect(a[a.indexOf('--permission-mode') + 1]).toBe('dontAsk')
    for (const f of ['--strict-mcp-config', '--disable-slash-commands', '--verbose', '-p'])
      expect(a).toContain(f)
    expect(a[a.indexOf('--setting-sources') + 1]).toBe('')
    expect(a).not.toContain('--safe-mode')
    expect(a[a.indexOf('--mcp-config') + 1]).toBe('/tmp/mcp.json')
    expect(a[a.indexOf('--append-system-prompt-file') + 1]).toBe('/tmp/sys.md')
  })
  it('explicitly denies shell, file, web and agent tools as a second barrier', () => {
    const a = buildArgv(base)
    const denied = a[a.indexOf('--disallowedTools') + 1] ?? ''
    for (const t of ['Bash', 'Edit', 'Write', 'WebFetch', 'WebSearch', 'Task'])
      expect(denied).toContain(t)
  })
  it('never uses flags that skip permissions', () => {
    expect(buildArgv(base).join(' ')).not.toMatch(/dangerously|bypass/i)
  })
})
