import { describe, expect, it } from 'vitest'
import { runBrowser } from './run-browser'

const alive = (pid: number): boolean => {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

describe('runBrowser', () => {
  it('resolves undefined when the program exits 0', async () => {
    const r = await runBrowser(process.execPath, ['-e', '0'], new AbortController().signal)
    expect(r).toBeUndefined()
  })

  it('reports the end of the output when the program fails', async () => {
    const r = await runBrowser(
      process.execPath,
      ['-e', 'console.error("boom");process.exit(3)'],
      new AbortController().signal,
    )
    expect(r).toContain('boom')
  })

  it('kills the whole process tree on abort', async () => {
    const ctrl = new AbortController()
    const code = `const c=require('child_process').spawn(process.execPath,['-e','setInterval(()=>{},1000)']);console.log(c.pid);setInterval(()=>{},1000)`
    let childPid = 0
    const pending = runBrowser(process.execPath, ['-e', code], ctrl.signal, (line) => {
      childPid = Number(line)
      ctrl.abort()
    })
    expect(await pending).toBe('Cancelled')
    expect(childPid).toBeGreaterThan(0)
    await new Promise((r) => setTimeout(r, 300))
    expect(alive(childPid)).toBe(false)
  })

  it('reports a program that cannot start', async () => {
    const r = await runBrowser('/no/such/browser', [], new AbortController().signal)
    expect(r).toContain('Could not start')
  })
})
