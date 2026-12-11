import { describe, expect, it } from 'vitest'
import { runProcess } from './process'

const node = (code: string) => ({ file: process.execPath, args: ['-e', code] })

describe('AC-47 host.run runs a program to the end and kills it on abort', () => {
  it('returns the exit code, stdout and stderr, and streams lines', async () => {
    const lines: string[] = []
    const r = await runProcess(
      node('console.log("a"); console.log("b"); console.error("oops"); process.exit(3)'),
      { signal: new AbortController().signal, onLine: (l) => lines.push(l) },
    )
    expect(r).toEqual({ code: 3, stdout: 'a\nb\n', stderr: 'oops\n' })
    expect(lines).toEqual(['a', 'b'])
  })
  it('rejects "Cancelled" when the signal aborts', async () => {
    const ac = new AbortController()
    const run = runProcess(node('setInterval(() => {}, 1000)'), { signal: ac.signal })
    setTimeout(() => ac.abort(), 100)
    await expect(run).rejects.toThrow('Cancelled')
  })
  it('rejects with a plain message when the program cannot start', async () => {
    await expect(
      runProcess(
        { file: '/nope/missing-program', args: [] },
        { signal: new AbortController().signal },
      ),
    ).rejects.toThrow(/Could not start missing-program/)
  })
})
