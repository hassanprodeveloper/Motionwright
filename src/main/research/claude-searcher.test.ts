import { chmod, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { runSearcherContract } from './contract-suite'
import { createClaudeSearcher } from './claude-searcher'
import { searchArgv, searchPrompt } from './search-argv'
import { parseSearchStream } from './search-parse'

const fixture = join(import.meta.dirname, 'fixtures', 'websearch-stream.jsonl')
const posix = process.platform === 'win32' ? describe.skip : describe

describe('searchArgv', () => {
  const a = searchArgv()
  const after = (flag: string): string | undefined => a[a.indexOf(flag) + 1]
  it('allows only WebSearch and no MCP server', () => {
    expect(after('--tools')).toBe('WebSearch')
    expect(after('--allowedTools')).toBe('WebSearch')
    expect(after('--permission-mode')).toBe('dontAsk')
    expect(a).toContain('--strict-mcp-config')
    expect(JSON.parse(after('--mcp-config') ?? '')).toEqual({ mcpServers: {} })
    expect(after('--setting-sources')).toBe('')
    for (const f of ['--disable-slash-commands', '--no-session-persistence', '-p', '--verbose'])
      expect(a).toContain(f)
  })
  it('denies every other tool, and never lists an app tool', () => {
    const denied = (after('--disallowedTools') ?? '').split(',')
    for (const t of ['Bash', 'Edit', 'Write', 'WebFetch', 'Read', 'Task'])
      expect(denied).toContain(t)
    expect(a.join(' ')).not.toContain('motionwright')
  })
  it('puts the query in the prompt as a JSON string, not in the arguments', () => {
    expect(a.join(' ')).not.toContain('kinetic')
    expect(searchPrompt('kinetic "type"')).toContain('"kinetic \\"type\\""')
  })
})

describe('parseSearchStream on the recorded real output', () => {
  it('reads the links from the tool result, not from the summary', async () => {
    const lines = (await readFile(fixture, 'utf8')).split('\n').filter(Boolean)
    const out = parseSearchStream(lines)
    expect(out.ok).toBe(true)
    if (out.ok) {
      expect(out.results).toHaveLength(8)
      expect(out.results[0]?.url).toBe(
        'https://www.b2w.tv/blog/kinetic-typography-animation-videos',
      )
    }
  })
  it('fails when there is no tool result', () => {
    expect(parseSearchStream(['{"type":"result","is_error":false,"result":"done"}']).ok).toBe(false)
  })
  it('reports search as unavailable when the tool was refused', () => {
    const line = JSON.stringify({
      type: 'user',
      message: {
        content: [
          {
            type: 'tool_result',
            is_error: true,
            content: 'Permission denied: WebSearch is not available',
          },
        ],
      },
    })
    expect(parseSearchStream([line])).toMatchObject({ ok: false, unavailable: true })
  })
  it('ignores a poisoned link list and bad lines', () => {
    const line = JSON.stringify({
      type: 'user',
      message: {
        content: [
          {
            type: 'tool_result',
            content:
              'Links: [{"title":"x","url":"javascript:1"},{"title":"ok","url":"https://a.com/"}]',
          },
        ],
      },
    })
    const out = parseSearchStream(['not json', line])
    expect(out).toEqual({ ok: true, results: [{ title: 'ok', url: 'https://a.com/' }] })
  })
})

let dir: string
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-search-'))
})
async function fakeClaude(name: string, body: string): Promise<string> {
  const file = join(dir, name)
  await writeFile(file, `#!/bin/sh\n${body}\n`)
  await chmod(file, 0o755)
  return file
}
const searcherFor = (bin: string, timeoutMs = 45_000) =>
  createClaudeSearcher({ claudePath: async () => bin, timeoutMs })

posix('ClaudeSearcher with a fake claude', () => {
  it('runs claude with the locked-down arguments and the query on stdin', async () => {
    const log = join(dir, 'args.txt')
    const bin = await fakeClaude('rec', `echo "$@" > ${log}\ncat >> ${log}\ncat ${fixture}`)
    const out = await searcherFor(bin).search('kinetic type trends', new AbortController().signal)
    expect(out.ok).toBe(true)
    const text = await readFile(log, 'utf8')
    expect(text).toContain('--tools WebSearch')
    expect(text).toContain('kinetic type trends')
  })
  it('fails with a plain message when claude is not ready', async () => {
    const s = createClaudeSearcher({ claudePath: async () => undefined })
    expect(await s.search('abc', new AbortController().signal)).toMatchObject({ ok: false })
  })
  it('times out and kills a search that never answers', async () => {
    const bin = await fakeClaude('slow', 'cat >/dev/null\nexec sleep 30')
    const out = await searcherFor(bin, 200).search('abc', new AbortController().signal)
    expect(out).toMatchObject({ ok: false })
  })
  it('reports a failed run', async () => {
    const bin = await fakeClaude('bad', 'cat >/dev/null\necho "boom" >&2\nexit 3')
    expect(await searcherFor(bin).search('abc', new AbortController().signal)).toMatchObject({
      ok: false,
    })
  })
})

if (process.platform !== 'win32') {
  runSearcherContract('ClaudeSearcher (fake claude)', {
    normal: () => ({
      search: async (q, s) => {
        const bin = await fakeClaude('c-ok', `cat >/dev/null\ncat ${fixture}`)
        return searcherFor(bin).search(q, s)
      },
    }),
    hanging: () => ({
      search: async (q, s) => {
        const bin = await fakeClaude('c-hang', 'cat >/dev/null\nexec sleep 30')
        return searcherFor(bin).search(q, s)
      },
    }),
  })
}
