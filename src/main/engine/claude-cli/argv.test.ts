import { describe, expect, it } from 'vitest'
import { buildArgv, DENIED_BUILTIN_TOOLS, qualifiedToolName } from './argv'
import type { ArgvInput } from './argv'

const base: ArgvInput = {
  newSessionId: 'new-id',
  mcpConfigPath: '/tmp/t/mcp.json',
  systemPromptPath: '/tmp/t/system.md',
  serverName: 'motionwright',
  allowedTools: ['studio_ask', 'tools_find', 'video_render'],
}
const after = (a: string[], flag: string): string | undefined => a[a.indexOf(flag) + 1]

describe('claude-cli argv', () => {
  it('AC-1 starts a new session with --session-id and never --resume', () => {
    const a = buildArgv(base)
    expect(after(a, '--session-id')).toBe('new-id')
    expect(a).not.toContain('--resume')
  })

  it('AC-1 continues an engine session with --resume and never --session-id', () => {
    const a = buildArgv({ ...base, resumeId: 'old-id' })
    expect(after(a, '--resume')).toBe('old-id')
    expect(a).not.toContain('--session-id')
  })

  it('AC-2 streams json in and out with partial messages', () => {
    const a = buildArgv(base)
    expect(a[0]).toBe('-p')
    expect(after(a, '--input-format')).toBe('stream-json')
    expect(after(a, '--output-format')).toBe('stream-json')
    expect(a).toContain('--verbose')
    expect(a).toContain('--include-partial-messages')
  })

  it('AC-2 switches built-in tools, settings and slash commands off and uses only our MCP config', () => {
    const a = buildArgv(base)
    expect(after(a, '--tools')).toBe('')
    expect(after(a, '--permission-mode')).toBe('dontAsk')
    expect(after(a, '--setting-sources')).toBe('')
    expect(a).toContain('--disable-slash-commands')
    expect(a).toContain('--strict-mcp-config')
    expect(after(a, '--mcp-config')).toBe('/tmp/t/mcp.json')
    expect(after(a, '--append-system-prompt-file')).toBe('/tmp/t/system.md')
  })

  it('AC-2 never uses flags that skip permissions or drop the MCP server', () => {
    const joined = buildArgv(base).join(' ')
    expect(joined).not.toMatch(/dangerously|bypass/i)
    expect(joined).not.toContain('--safe-mode')
  })

  it('AC-3 allows exactly the turn tools by qualified name, without a wildcard', () => {
    const a = buildArgv(base)
    const allowed = (after(a, '--allowedTools') ?? '').split(/[ ,]+/).filter(Boolean)
    expect(allowed).toEqual([
      'mcp__motionwright__studio_ask',
      'mcp__motionwright__tools_find',
      'mcp__motionwright__video_render',
    ])
    expect(a.join(' ')).not.toContain('*')
  })

  it('AC-3 qualifies a tool name with the server', () => {
    expect(qualifiedToolName('motionwright', 'logo_make')).toBe('mcp__motionwright__logo_make')
  })

  it('AC-3 denies shell, file, web and agent built-ins explicitly', () => {
    const denied = after(buildArgv(base), '--disallowedTools') ?? ''
    for (const t of DENIED_BUILTIN_TOOLS) expect(denied).toContain(t)
  })
})
