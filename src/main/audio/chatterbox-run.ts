import { spawn } from 'node:child_process'
import { rm } from 'node:fs/promises'
import { constants, cpus, setPriority } from 'node:os'
import { z } from 'zod'
import { CloneError, takeFile } from './clone-port'
import type { CloneRequest, CloneResult } from './clone-port'
import { devicePolicy } from './device-policy'
import { killTree, treeSpawnOptions } from './kill-tree'
import type { EnginePaths } from './voice-engine-paths'

const Event = z.discriminatedUnion('event', [
  z.object({ event: z.literal('loaded') }).passthrough(),
  z.object({
    event: z.literal('take'),
    lineId: z.string(),
    take: z.number().int(),
    file: z.string(),
    seconds: z.number().positive(),
    reused: z.boolean().optional(),
  }),
  z.object({ event: z.literal('done') }),
  z.object({ event: z.literal('error'), code: z.string().optional(), message: z.string() }),
])

/** Threads the engine may use: half the cores, 1 to 4, so the app stays responsive (spec 047). */
export const voiceThreads = (): number => Math.min(4, Math.max(1, Math.floor(cpus().length / 2)))

/**
 * No take for this long means the engine is stuck. A take on a slow CPU can take over a minute (spec 038 spike: 69 s
 * for 5 s of audio), so this is far looser than the 3 minutes measured for the old preset engine.
 */
export const IDLE_MS = 600_000

const CODES: Record<string, CloneError['code']> = { reference_missing: 'ReferenceMissing' }

/** Runs chatterbox.py once for a request: parses its events, reports progress, kills it on cancel. */
export function runSidecar(
  deps: { script: string; device?: string; platform?: string; arch?: string; idleMs?: number },
  paths: EnginePaths,
  r: CloneRequest,
): Promise<CloneResult> {
  const policy = devicePolicy(
    deps.platform ?? process.platform,
    deps.arch ?? process.arch,
    deps.device,
  )
  const total = r.lines.length * r.takes
  const taken = new Map<string, CloneResult['lines'][number]['takes']>()
  const expected = r.lines.flatMap((l) =>
    Array.from({ length: r.takes }, (_, i) => takeFile(r.outDir, l.id, i + 1)),
  )
  // a resumable run keeps the finished takes so the next run only makes the missing ones
  const cleanUp = () =>
    Promise.all(
      expected.flatMap((f) => [
        ...(r.keep ? [] : [rm(f, { force: true })]),
        rm(`${f}.part`, { force: true }),
      ]),
    )
  return new Promise((resolve, reject) => {
    const child = spawn(paths.python, ['-I', deps.script], {
      ...treeSpawnOptions,
      env: { ...process.env, PYTHONIOENCODING: 'utf-8', HF_HUB_OFFLINE: '1', ...policy.env },
    })
    try {
      if (child.pid) setPriority(child.pid, constants.priority.PRIORITY_BELOW_NORMAL)
    } catch {
      // not permitted on this system: normal priority
    }
    let buffer = ''
    let stderr = ''
    let finished = false
    let idle: NodeJS.Timeout | undefined
    let failure: CloneError | undefined
    const stop = (error: CloneError) => {
      failure ??= error
      killTree(child)
    }
    const arm = () => {
      clearTimeout(idle)
      idle = setTimeout(
        () => stop(new CloneError('EngineFailed', 'The voice engine stopped answering.')),
        deps.idleMs ?? IDLE_MS,
      )
    }
    arm()
    const onEvent = (raw: string) => {
      arm()
      let parsed: z.infer<typeof Event>
      try {
        parsed = Event.parse(JSON.parse(raw))
      } catch {
        return // not an event: ignore stray output
      }
      if (parsed.event === 'take') {
        const list = taken.get(parsed.lineId) ?? []
        list.push({ file: parsed.file, seconds: parsed.seconds, seed: r.seed + parsed.take })
        taken.set(parsed.lineId, list)
        r.onProgress?.({
          lineId: parsed.lineId,
          take: parsed.take,
          done: [...taken.values()].flat().length,
          total,
          seconds: parsed.seconds,
          ...(parsed.reused ? { reused: true } : {}),
        })
      } else if (parsed.event === 'done') finished = true
      else if (parsed.event === 'error')
        stop(new CloneError(CODES[parsed.code ?? ''] ?? 'EngineFailed', parsed.message))
    }
    const onAbort = () => stop(new CloneError('Cancelled', 'Speaking was cancelled.'))
    r.signal?.addEventListener('abort', onAbort, { once: true })
    child.stdout.on('data', (d: Buffer) => {
      buffer += d.toString('utf8')
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''
      lines.forEach(onEvent)
    })
    child.stderr.on('data', (d: Buffer) => (stderr = (stderr + d.toString('utf8')).slice(-4000)))
    child.on('error', (e) =>
      stop(new CloneError('EngineFailed', `The voice engine did not start: ${e.message}`)),
    )
    child.on('close', (code) => {
      clearTimeout(idle)
      r.signal?.removeEventListener('abort', onAbort)
      if (buffer) onEvent(buffer)
      const last = stderr.trim().split('\n').at(-1) ?? ''
      const error =
        failure ??
        (finished && code === 0
          ? undefined
          : new CloneError(
              'EngineFailed',
              last || `The voice engine stopped with code ${String(code)}.`,
            ))
      if (!error)
        return resolve({ lines: r.lines.map((l) => ({ id: l.id, takes: taken.get(l.id) ?? [] })) })
      void cleanUp().then(() => reject(error))
    })
    child.stdin.on('error', () => undefined) // the engine may exit before reading
    child.stdin.end(
      JSON.stringify({
        reference: r.reference,
        weightsDir: paths.weightsDir,
        outDir: r.outDir,
        seed: r.seed,
        takes: r.takes,
        lines: r.lines,
        allowMps: policy.allowMps,
        threads: voiceThreads(),
        ...(r.keep ? { resume: true } : {}),
        ...(policy.device ? { device: policy.device } : {}),
      }),
    )
  })
}
