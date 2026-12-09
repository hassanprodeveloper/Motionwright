import type { ChatBlock } from '@shared/blocks-stream'
import { formatElapsed } from './turn-view'

const firstString = (input: unknown): string | undefined => {
  if (typeof input === 'string') return input
  if (input && typeof input === 'object')
    return Object.values(input).find((v): v is string => typeof v === 'string' && v.length > 0)
  return undefined
}

const host = (value: string): string => {
  try {
    return new URL(value).hostname.replace(/^www\./, '')
  } catch {
    return value
  }
}

/** Tool name without the MCP prefix, keeping underscores ("make_voiceover"). */
export const bareToolName = (name: string): string => name.replace(/^mcp__.+?__/, '')

/** "Searching the web for X", "Reading page example.com" or "Calling make_voiceover". */
export function toolActivity(name: string, input: unknown): string {
  const bare = bareToolName(name)
  const arg = firstString(input)
  if (/search/i.test(bare) && arg) return `Searching the web for ${arg}`
  if (/search/i.test(bare)) return 'Searching the web'
  if (/(fetch|read_?page|open_?page|browse)/i.test(bare) && arg) return `Reading page ${host(arg)}`
  return `Calling ${bare}`
}

const percent = (f?: number): string => (f === undefined ? '' : ` ${Math.round(f * 100)}%`)

/** The one line that says what Claude is doing now, read from the newest active block of the turn. */
export function activityLine(blocks: readonly ChatBlock[]): string {
  const last = blocks[blocks.length - 1]
  if (last?.type === 'text' && last.role === 'agent') return 'Writing…'
  for (let i = blocks.length - 1; i >= 0; i--) {
    const b = blocks[i]
    if (b?.type === 'tool' && b.state === 'running') return `${toolActivity(b.name, b.input)}…`
    if (b?.type === 'thinking' && !b.isDone) return 'Thinking…'
    if (b?.type === 'research' && b.state === 'searching')
      return b.kind === 'page' && b.url
        ? `Reading page ${host(b.url)}…`
        : `Searching the web for ${b.query}…`
    if (
      b?.type === 'progress' &&
      (b.state === 'running' || b.state === 'queued' || b.state === 'retrying')
    ) {
      const what = b.stage === 'draft' ? 'draft' : 'final video'
      return b.state === 'queued'
        ? `Render of the ${what} is queued…`
        : `Rendering ${what}${percent(b.fraction)}…`
    }
  }
  return 'Working…'
}

/** Time a step took ("4s"), ticking while it runs; undefined when no start time is known. */
export function stepElapsed(block: ChatBlock, now: number): string | undefined {
  if (block.type !== 'tool' && block.type !== 'thinking') return undefined
  if (block.startedAt === undefined) return undefined
  const running = block.type === 'tool' ? block.state === 'running' : !block.isDone
  const end = block.endedAt ?? (running ? now : undefined)
  return end === undefined ? undefined : formatElapsed(end - block.startedAt)
}
