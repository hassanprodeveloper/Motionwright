import { EventEmitter } from 'node:events'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { PassThrough } from 'node:stream'
import { describe, expect, it } from 'vitest'
import { collect, request, runRendererContract } from './contract-suite'
import { createHyperframesRenderer } from './hyperframes'
import type { RenderProcess, SpawnRender } from './hyperframes'

const tools = async () => ({ browser: '/b', ffmpeg: '/f', ffprobe: '/p' })
const target = () => ({ file: '/electron', args: ['/hf.mjs'] })

type Script = (child: FakeChild, args: string[]) => void
class FakeChild extends EventEmitter {
  pid = 4242
  stdout = new PassThrough()
  stderr = new PassThrough()
  killed = false
  kill = (): boolean => {
    this.killed = true
    setImmediate(() => this.emit('close', null))
    return true
  }
}
const outFileOf = (args: string[]): string => args[args.indexOf('-o') + 1] ?? ''

const make = (
  script: Script,
  spawned: { env?: Record<string, string | undefined>; args?: string[]; child?: FakeChild } = {},
) =>
  createHyperframesRenderer({
    target,
    tools,
    spawnProcess: ((file, args, env) => {
      const child = new FakeChild()
      Object.assign(spawned, { env, args, child })
      setImmediate(() => script(child, args))
      return child as unknown as RenderProcess
    }) satisfies SpawnRender,
    kill: (c) => void (c as unknown as FakeChild).kill(),
  })

const succeed: Script = (child, args) => {
  child.stdout.write('@hf-progress {"code":"capture","done":5,"total":10,"pct":40}\n')
  mkdirSync(dirname(outFileOf(args)), { recursive: true })
  writeFileSync(outFileOf(args), 'video')
  child.stdout.end()
  child.emit('close', 0)
}

runRendererContract('HyperframesRenderer (fake process)', {
  normal: () => make(succeed),
  failing: () =>
    make((child) => {
      child.stderr.write('✗  Render failed\n\n   boom\n')
      child.emit('close', 1)
    }),
  hanging: () => make(() => undefined),
})

describe('HyperframesRenderer', () => {
  it('passes the bundled script, the arguments and our tools to the process', async () => {
    const spawned: { env?: Record<string, string | undefined>; args?: string[] } = {}
    await collect(make(succeed, spawned), await request())
    expect(spawned.args?.slice(0, 2)).toEqual(['/hf.mjs', 'render'])
    expect(spawned.env).toMatchObject({ HYPERFRAMES_FFPROBE_PATH: '/p', ELECTRON_RUN_AS_NODE: '1' })
  })

  it('turns progress lines into events and the exit into done', async () => {
    const events = await collect(make(succeed), await request())
    expect(events[0]).toEqual({ type: 'progress', fraction: 0.4, stage: 'Drawing frames 5 of 10' })
    expect(events.at(-1)?.type).toBe('done')
  })

  it('reports the readable failure message from stderr', async () => {
    const r = make((child) => {
      child.stderr.write('[WARN] noise\n✗  Render failed\n\n   FFprobe not found\n')
      child.emit('close', 1)
    })
    expect((await collect(r, await request())).at(-1)).toEqual({
      type: 'error',
      error: expect.stringContaining('FFprobe not found'),
    })
  })

  it('fails when exit is 0 but no file was written', async () => {
    const r = make((child) => child.emit('close', 0))
    expect((await collect(r, await request())).at(-1)).toMatchObject({
      type: 'error',
      error: expect.stringMatching(/no video/i),
    })
  })

  it('names a missing tool instead of starting', async () => {
    const r = createHyperframesRenderer({ target, tools: async () => ({ missing: 'ffprobe' }) })
    expect((await collect(r, await request())).at(-1)).toMatchObject({
      type: 'error',
      error: expect.stringMatching(/ffprobe is not installed/),
    })
  })

  it('kills the process when aborted', async () => {
    const spawned: { child?: FakeChild } = {}
    const ctrl = new AbortController()
    const pending = request(ctrl.signal).then((req) =>
      collect(
        make(() => undefined, spawned),
        req,
      ),
    )
    setTimeout(() => ctrl.abort(), 30)
    await pending
    expect(spawned.child?.killed).toBe(true)
  })
})
