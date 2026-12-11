import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { lintArgs, parseLintOutput } from './hyperframes-lint'

describe('AC-43 hyperframes lint stays a video check (ported from src/main/guard)', () => {
  it('runs lint with JSON output', () => {
    expect(lintArgs('/work/composition')).toEqual(['lint', '/work/composition', '--json'])
  })
  it('keeps errors and warnings, drops studio_* notes, relative file', async () => {
    const json = await readFile(join(__dirname, '..', 'fixtures', 'hyperframes-lint.json'), 'utf8')
    const f = parseLintOutput(`noise before\n${json}\nnoise after`, '/work/composition')
    expect(f[0]).toMatchObject({
      code: 'hyperframes',
      severity: 'error',
      message: expect.stringContaining('missing_timeline_registry'),
      fix: expect.stringContaining('__timelines'),
      where: 'index.html',
    })
    expect(f.some((x) => x.message.includes('studio_'))).toBe(false)
    expect(f.every((x) => x.code === 'hyperframes')).toBe(true)
  })
  it('throws a plain error on output it cannot read', () => {
    expect(() => parseLintOutput('not json', '/w')).toThrow(/cannot read/)
  })
})
