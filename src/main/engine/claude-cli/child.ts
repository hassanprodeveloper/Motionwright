import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import type { EngineTurnInput } from '../port'
import { stdinMessage } from './stdin'
import { createStreamParser } from './stream'
import type { ParsedLine, ResultLine } from './stream'

export type ChildRun = {
  /** Parsed stdout lines; ends when stdout closes or the turn aborts. */
  events: AsyncIterable<ParsedLine>
  /** After `events` ends: the result line (if any), the stderr tail and the exit code. */
  finished: () => Promise<{ result?: ResultLine; stderr: string; code: number | null }>
}

type ChildInput = {
  bin: string
  argv: string[]
  env: NodeJS.ProcessEnv
  turn: Pick<
    EngineTurnInput,
    'workingDir' | 'signal' | 'prompt' | 'bearings' | 'transcript' | 'images'
  >
}

/**
 * Spawns one `claude` turn: writes the stdin message, reads stdout line by line through the stream parser,
 * keeps the last 2000 chars of stderr, and kills the child (and stops reading) when the signal aborts.
 */
export function runClaudeChild({ bin, argv, env, turn }: ChildInput): ChildRun {
  const child = spawn(bin, argv, {
    cwd: turn.workingDir,
    env,
    stdio: ['pipe', 'pipe', 'pipe'],
    windowsHide: true,
  })
  const lines = createInterface({ input: child.stdout })
  const kill = (): void => {
    lines.close()
    child.kill()
    child.stdout.destroy() // do not wait for grandchildren that keep the pipes open
    child.stderr.destroy()
  }
  turn.signal.addEventListener('abort', kill, { once: true })
  let stderr = ''
  child.stderr.on('data', (d: Buffer) => (stderr = (stderr + d.toString()).slice(-2000)))
  const exited = new Promise<number | null>((resolve) => {
    child.on('close', resolve)
    child.on('error', () => resolve(null))
  })
  child.stdin.on('error', () => undefined)
  child.stdin.end(stdinMessage(turn))

  let result: ResultLine | undefined
  const parse = createStreamParser()
  async function* events(): AsyncGenerator<ParsedLine> {
    try {
      for await (const line of lines)
        for (const e of parse(line)) {
          if (e.type === 'result') result = e
          yield e
        }
    } finally {
      lines.close()
    }
  }
  const finished = async (): Promise<Awaited<ReturnType<ChildRun['finished']>>> => {
    const code = turn.signal.aborted ? null : await exited
    turn.signal.removeEventListener('abort', kill)
    return { result, stderr, code }
  }
  return { events: events(), finished }
}
