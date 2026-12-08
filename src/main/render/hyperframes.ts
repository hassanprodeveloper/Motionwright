import { spawn } from 'node:child_process'
import type { EventEmitter } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { Readable } from 'node:stream'
import { createInterface } from 'node:readline'
import type { RenderEvent } from '@shared/render'
import type { Target } from '../modules/health'
import { buildRenderArgs, failureMessage, renderEnv } from './hyperframes-args'
import type { RenderTools } from './hyperframes-args'
import { killTree } from './kill-tree'
import type { Renderer } from './port'
import { parseProgressLine } from './progress'

/** The part of a child process the adapter uses, so tests can supply a fake one. */
export type RenderProcess = EventEmitter & {
  pid?: number
  stdout: Readable | null
  stderr: Readable | null
  kill: () => boolean
}
export type SpawnRender = (
  file: string,
  args: string[],
  env: Record<string, string | undefined>,
) => RenderProcess

type Deps = {
  /** The bundled Hyperframes script run on the app's own Node (same as the health check). */
  target: () => Target
  /** Our downloaded tools, or the name of the first one that is missing. */
  tools: () => Promise<RenderTools | { missing: string }>
  spawnProcess?: SpawnRender
  kill?: (child: RenderProcess) => void
}

const defaultSpawn: SpawnRender = (file, args, env) =>
  spawn(file, args, {
    env,
    detached: process.platform !== 'win32', // its own process group, so cancel can end the whole tree
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  })

/** Renderer capability on Hyperframes 0.10.25 (ADR 0003, 0015). Arguments and progress are code, no model. */
export function createHyperframesRenderer(deps: Deps): Renderer {
  const { spawnProcess = defaultSpawn, kill = killTree } = deps
  return {
    async *render(request) {
      const fail = (error: string): RenderEvent => ({ type: 'error', error })
      if (request.signal.aborted) return yield fail('Cancelled')
      const tools = await deps.tools()
      if ('missing' in tools)
        return yield fail(
          `${tools.missing} is not installed. Open Setup to install it, then retry.`,
        )
      await mkdir(dirname(request.outFile), { recursive: true })
      const target = deps.target()
      const child = spawnProcess(
        target.file,
        [...target.args, ...buildRenderArgs(request)],
        renderEnv(tools),
      )

      const queue: RenderEvent[] = []
      let wake: (() => void) | undefined
      const push = (e: RenderEvent): void => {
        queue.push(e)
        wake?.()
      }
      let stderr = ''
      let stdout = ''
      child.stderr?.on('data', (d: Buffer) => (stderr = (stderr + d.toString()).slice(-20_000)))
      if (child.stdout)
        createInterface({ input: child.stdout }).on('line', (line) => {
          stdout = (stdout + line + '\n').slice(-20_000)
          const p = parseProgressLine(line)
          if (p) push({ type: 'progress', fraction: p.fraction, stage: p.stage })
        })
      let ended = false
      child.on('error', (e: Error) => {
        ended = true
        push(fail(`Could not start the renderer: ${e.message}`))
      })
      child.on('close', (code: number | null) => {
        if (ended) return
        ended = true
        if (request.signal.aborted) push(fail('Cancelled'))
        else if (code === 0 && existsSync(request.outFile))
          push({ type: 'done', outFile: request.outFile })
        else if (code === 0) push(fail('The renderer finished but wrote no video file.'))
        else push(fail(failureMessage(stderr, stdout, request.compositionDir)))
      })
      const onAbort = (): void => {
        kill(child)
        // Grandchildren can keep the pipes open; do not wait for them to say the process is closed.
        setTimeout(() => {
          if (!ended) {
            ended = true
            push(fail('Cancelled'))
          }
        }, 1500).unref()
      }
      request.signal.addEventListener('abort', onAbort, { once: true })
      try {
        for (;;) {
          const next = queue.shift()
          if (next) {
            yield next
            if (next.type !== 'progress') return
          } else await new Promise<void>((resolve) => (wake = resolve))
        }
      } finally {
        request.signal.removeEventListener('abort', onAbort)
        if (!ended) kill(child) // the consumer stopped early: leave no process behind
      }
    },
  }
}
