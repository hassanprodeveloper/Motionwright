import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { runGuardContract, request } from './contract-suite'
import { createHyperframesLintGuard, lintArgs, parseLintOutput } from './hyperframes-lint'
import type { LintExec } from './hyperframes-lint'

const recorded = readFile(join(import.meta.dirname, 'fixtures/hyperframes-lint.json'), 'utf8')
const cleanJson = JSON.stringify({ ok: true, errorCount: 0, warningCount: 0, findings: [] })
const target = { file: '/electron', args: ['/hyperframes.mjs'] }
const guardWith = (exec: LintExec) => createHyperframesLintGuard({ target: () => target, exec })
const dir = async (): Promise<string> => {
  const d = await mkdtemp(join(tmpdir(), 'mw-lint-'))
  await writeFile(join(d, 'index.html'), '<p/>')
  return d
}

runGuardContract('HyperframesLintGuard', {
  clean: async () => ({
    guard: guardWith(async () => cleanJson),
    compositionDir: await dir(),
  }),
  flagged: async () => ({
    guard: guardWith(async () => recorded),
    compositionDir: await dir(),
  }),
})

describe('parseLintOutput on recorded output', () => {
  it('keeps real findings, drops studio_* notes, and shortens file paths', async () => {
    const findings = parseLintOutput(await recorded, '/work/composition')
    expect(findings.map((f) => f.code)).toEqual([
      'missing_timeline_registry',
      'missing_data_no_timeline',
    ])
    expect(findings[0]).toMatchObject({
      severity: 'error',
      file: 'index.html',
      fixHint: expect.stringContaining('window.__timelines'),
    })
  })
  it('drops info findings', () => {
    const json = JSON.stringify({
      findings: [{ code: 'x', severity: 'info', message: 'fyi' }],
    })
    expect(parseLintOutput(json, '/c')).toEqual([])
  })
  it('reads the JSON even when the tool prints text around it', () => {
    const text = `notice\n${JSON.stringify({ findings: [{ code: 'a', severity: 'error', message: 'm' }] })}\n`
    expect(parseLintOutput(text, '/c')).toHaveLength(1)
  })
  it('throws on output that is not the lint report', () => {
    expect(() => parseLintOutput('boom', '/c')).toThrow(/lint/i)
    expect(() => parseLintOutput('{"ok":true}', '/c')).toThrow(/lint/i)
  })
})

describe('HyperframesLintGuard', () => {
  it('runs hyperframes lint --json on the composition with the app Node', async () => {
    const calls: { file: string; args: string[]; env: Record<string, string | undefined> }[] = []
    const guard = guardWith(async (file, args, env) => (calls.push({ file, args, env }), cleanJson))
    await guard.check(request('/comp'))
    expect(calls[0]?.file).toBe('/electron')
    expect(calls[0]?.args).toEqual(['/hyperframes.mjs', ...lintArgs('/comp')])
    expect(lintArgs('/comp')).toEqual(['lint', '/comp', '--json'])
    expect(calls[0]?.env['ELECTRON_RUN_AS_NODE']).toBe('1')
    expect(calls[0]?.env['HYPERFRAMES_NO_TELEMETRY']).toBe('1')
  })
  it('rejects when the tool cannot run, so the runner can skip it', async () => {
    const guard = guardWith(async () => {
      throw new Error('spawn failed')
    })
    await expect(guard.check(request('/comp'))).rejects.toThrow(/spawn failed/)
  })
})

describe('HyperframesLintGuard for stills', () => {
  it('does not lint images, sliders or PDFs: they are plain pages, not video compositions', async () => {
    let ran = false
    const guard = guardWith(async () => ((ran = true), cleanJson))
    for (const kind of ['image', 'slider', 'pdf'] as const)
      expect(
        await guard.check({ compositionDir: await dir(), canvas: { width: 1, height: 1 }, kind }),
      ).toEqual([])
    expect(ran).toBe(false)
  })
})
