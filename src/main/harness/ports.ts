import type { McpEndpoint } from '../engine/port'
import type { Mention, Element, ElementRef } from '@shared/elements'
import type { Output, OutputKind, OutputVersion, VersionId } from '@shared/outputs'
import type { Job } from '@shared/jobs'
import type { ChatBlock } from '@shared/chat-blocks'
import type { SessionEvent, SessionEventInput } from '@shared/session-events'
import type { Availability, ToolCard, ToolManifest, Tombstone } from '@shared/tools/manifest'
import type { JobSpec } from '../tools/types'

/** Outputs and their versions (ADR 0023). Owned by W7. An output always has at least one version. */
export type OutputStore = {
  /** Creates the output with `files` (absolute paths) copied in as v1. */
  create: (input: {
    sessionId: string
    kind: OutputKind
    title: string
    destination?: string
    files: string[]
    meta?: Partial<Omit<OutputVersion, 'id' | 'createdAt' | 'files'>>
  }) => Promise<Output>
  /** Copies `files` (absolute paths) into `<output>/<vN>/` and makes it current. */
  addVersion: (
    ref: { sessionId: string; outputId: string },
    files: string[],
    meta?: Partial<Omit<OutputVersion, 'id' | 'createdAt' | 'files'>>,
  ) => Promise<Output>
  get: (sessionId: string, outputId: string) => Promise<Output | undefined>
  list: (sessionId?: string) => Promise<Output[]>
  /** Makes `to` current; newer versions go to the trash. */
  rollback: (sessionId: string, outputId: string, to: VersionId) => Promise<Output>
  absolutePath: (sessionId: string, outputId: string, relative: string) => string
}

/** Library elements for tools (ADR 0023, PRD R7). Owned by W7. */
export type ElementResolver = {
  get: (ref: ElementRef) => Promise<Element | undefined>
  /** Absolute file path; throws a plain-words error when the element is gone. */
  resolve: (ref: ElementRef) => Promise<string>
  /** `limit` defaults to the @-mention picker size (8); pass more to list everything of a kind. */
  search: (query: string, kinds?: Element['kind'][], limit?: number) => Promise<Element[]>
}

/** One trash for every delete (outputs, versions, elements, collections, sessions). Owned by W7. */
export type Trash = {
  /** Moves an absolute path into the trash; returns the trash id. */
  put: (path: string, meta: { kind: string; title: string }) => Promise<string>
  restore: (trashId: string) => Promise<void>
  empty: () => Promise<void>
  /** Runs after an item of `kind` is restored (e.g. W7 pushes `sessionsChanged` for sessions). */
  onRestore: (kind: string, handler: (restoredPath: string) => Promise<void>) => void
}

/** The global queue (ADR 0022). Owned by W3. */
export type JobQueue = {
  enqueue: (spec: JobSpec) => Promise<{ job: Job; position: number }>
  cancel: (jobId: string) => Promise<Job>
  /** Re-runs a failed or interrupted job as a new job (`retryOf` set). */
  retry: (jobId: string) => Promise<Job>
  get: (jobId: string) => Promise<Job | undefined>
  list: (filter?: { sessionId?: string }) => Promise<Job[]>
  /** Called once at boot: running → interrupted, then starts queued jobs. */
  recover: () => Promise<void>
  /** Called at quit: stops runners, keeps queued jobs on disk. */
  shutdown: () => Promise<void>
  onChange: (listener: (job: Job) => void) => () => void
}

/** Holding jobs back (spec 054 AC-21, AC-26). Owned by W3. */
export type JobHold = {
  /** Queued jobs of the chat become `paused`; a running resumable job stops at its next part. */
  pauseSession: (sessionId: string) => Promise<void>
  /** Held jobs go back in their original order. */
  resumeSession: (sessionId: string) => Promise<void>
  /** Nothing new starts app-wide; running resumable jobs stop at their next part. */
  pauseAll: () => Promise<void>
  resumeAll: () => Promise<void>
  pausedAll: () => boolean
}

/** Tool catalog and discovery (ADR 0021). Owned by W2. */
export type Catalog = {
  manifests: () => ToolManifest[]
  core: () => ToolManifest[]
  find: (
    query: string,
    opts: { loaded: string[]; limit?: number; pack?: string },
  ) => Promise<ToolCard[]>
  availability: (name: string) => Promise<Availability>
  tombstone: (name: string) => Tombstone | undefined
  /** One line per available pack, for the fixed system prompt. */
  packLines: () => string[]
  skillFor: (pack: string) => string | undefined
}

/** Pushes events to the renderer. `seq` is assigned here, per session. Owned by W4. */
export type EventBus = {
  session: (event: SessionEventInput) => SessionEvent
  jobChanged: (job: Job) => void
  sessionsChanged: () => void
}

/**
 * The saved chat of a session (`chat.ndjson`). `add`/`patch` save and push; a `transient` patch only
 * pushes (streaming text). Owned by W4, used by W1 and tools.
 */
export type ChatLog = {
  add: (sessionId: string, block: ChatBlock) => Promise<SessionEvent>
  patch: (
    sessionId: string,
    id: string,
    patch: Record<string, unknown>,
    opts?: { transient?: boolean },
  ) => Promise<SessionEvent>
  read: (sessionId: string) => Promise<{ blocks: ChatBlock[]; lastSeq: number }>
}

/**
 * Serves the harness tools to the engine over MCP for one turn (ADR 0021). Owned by W2, used by W1.
 * The listing is core + discovery + `session.state.loadedTools`, fixed for the turn.
 */
export type ToolServer = {
  openTurn: (
    sessionId: string,
    turnId: string,
    signal: AbortSignal,
  ) => Promise<McpEndpoint & { close: () => Promise<void> }>
}

/** Starts turns for sessions; used by chat IPC (W4) and auto-resume (W1). Owned by W1. */
export type TurnRunner = {
  /** Accepts the message and returns; the turn runs now or waits in the FIFO (maxConcurrentTurns). */
  send: (
    sessionId: string,
    prompt: { text: string; imageIds?: string[]; mentions?: Mention[] },
    mode: 'queue' | 'interrupt',
  ) => Promise<void>
  cancel: (sessionId: string) => Promise<void>
  cancelQueued: (sessionId: string, queuedId: string) => Promise<void>
  /** Re-runs the last user message after a failed turn. */
  retry: (sessionId: string) => Promise<void>
  isRunning: (sessionId: string) => boolean
  /** Resolves when the session has no running or queued turn. */
  idle: (sessionId: string) => Promise<void>
}
