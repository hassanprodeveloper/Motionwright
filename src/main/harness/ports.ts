import type { McpEndpoint } from '../engine/port'
import type { Mention } from '@shared/elements'
import type { Output, OutputKind, OutputVersion, VersionId } from '@shared/outputs'
import type { Job } from '@shared/jobs'
import type { SessionEvent, SessionEventInput } from '@shared/session-events'
import type { Availability, ToolCard, ToolManifest, Tombstone } from '@shared/tools/manifest'
import type { JobSpec } from '../tools/types'

/** Outputs and their versions (ADR 0023). Owned by workstream W7. */
export type OutputStore = {
  create: (input: { sessionId: string; kind: OutputKind; title: string; destination?: string }) => Promise<Output>
  /** Copies `files` (absolute paths) into `<output>/<vN>/` and makes it current. */
  addVersion: (ref: { sessionId: string; outputId: string }, files: string[], meta?: Partial<OutputVersion>) => Promise<Output>
  get: (sessionId: string, outputId: string) => Promise<Output | undefined>
  list: (sessionId?: string) => Promise<Output[]>
  /** Makes `to` current; newer versions go to the trash. */
  rollback: (sessionId: string, outputId: string, to: VersionId) => Promise<Output>
  absolutePath: (sessionId: string, outputId: string, relative: string) => string
}

/** The global queue (ADR 0022). Owned by workstream W3. */
export type JobQueue = {
  enqueue: (spec: JobSpec) => Promise<{ job: Job; position: number }>
  cancel: (jobId: string) => Promise<Job>
  get: (jobId: string) => Promise<Job | undefined>
  list: (filter?: { sessionId?: string }) => Promise<Job[]>
  /** Called once at boot: running → interrupted, then starts queued jobs. */
  recover: () => Promise<void>
  onChange: (listener: (job: Job) => void) => () => void
}

/** Tool catalog and discovery (ADR 0021). Owned by workstream W2. */
export type Catalog = {
  manifests: () => ToolManifest[]
  core: () => ToolManifest[]
  find: (query: string, opts: { loaded: string[]; limit?: number }) => Promise<ToolCard[]>
  availability: (name: string) => Promise<Availability>
  tombstone: (name: string) => Tombstone | undefined
  /** One line per available pack, for the fixed system prompt. */
  packLines: () => string[]
  skillFor: (pack: string) => string | undefined
}

/** Pushes events to the renderer. `seq` is assigned here, per session. Owned by workstream W4. */
export type EventBus = {
  session: (event: SessionEventInput) => SessionEvent
  jobChanged: (job: Job) => void
  sessionsChanged: () => void
}

/**
 * Serves the harness tools to the engine over MCP for one turn (ADR 0021). Owned by W2, used by W1.
 * The listing is core + discovery + `session.state.loadedTools`, fixed for the turn.
 */
export type ToolServer = {
  openTurn: (sessionId: string, signal: AbortSignal) => Promise<McpEndpoint & { close: () => Promise<void> }>
}

/** Starts turns for sessions; used by chat IPC (W4) and auto-resume (W1). Owned by W1. */
export type TurnRunner = {
  /** Runs now, or waits in the FIFO when `maxConcurrentTurns` are running. */
  send: (sessionId: string, prompt: { text: string; imageIds?: string[]; mentions?: Mention[] }, mode: 'queue' | 'interrupt') => Promise<void>
  cancel: (sessionId: string) => Promise<void>
  isRunning: (sessionId: string) => boolean
}
