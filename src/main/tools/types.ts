import type { z } from 'zod'
import type { PackManifest, ToolManifest, ToolOutcome } from '@shared/tools/manifest'
import type { ChatBlock } from '@shared/chat-blocks'
import type { Job, JobLane } from '@shared/jobs'
import type { Session } from '@shared/sessions'
import type { ElementResolver, JobQueue, OutputStore } from '../harness/ports'

/** What a tool may use while it runs. Everything a tool touches goes through here, so tests can fake it. */
export type ToolContext = {
  session: Session
  /** `<data>/sessions/<id>`; tools write only inside it. */
  sessionDir: string
  /** `<data>`; for app-wide stores such as brand kits. */
  dataDir: string
  /** Id of the running turn; per-turn limits key on it. */
  turnId: string
  signal: AbortSignal
  /** Adds a block to the chat (questions card, plan, note). Returns the block id. */
  emit: (block: ChatBlock) => Promise<string>
  /** Changes a block this tool added earlier (saved). */
  patchBlock: (blockId: string, patch: Record<string, unknown>) => Promise<void>
  /**
   * Changes the bearings (brief, plan, notes, brand kit). Pass a function to read-modify-write: it runs
   * inside the session's write lock on the fresh state, so parallel tool calls never lose an edit.
   */
  updateState: (patch: StatePatch) => Promise<Session>
  /** No rollback here: rollback goes through the outputs service so chat and kits stay in step. */
  outputs: Omit<OutputStore, 'rollback'>
  elements: ElementResolver
  jobs: Pick<JobQueue, 'get' | 'list' | 'cancel'>
  /** Queues a job; the harness posts the `job` chat block and, when `waitedOn`, adds it to `state.waitingOn`. */
  enqueue: (spec: JobSpec) => Promise<{ jobId: string; position: number }>
  /** Pause, continue or stop this chat's work (spec 054); absent in tests that do not need it. */
  sessionControl?: SessionControl
  /** Absolute path of an installed module's program or folder, or undefined when missing. */
  modulePath: (moduleId: string) => Promise<string | undefined>
}

/** What the jobs tools may do to a chat (spec 054 AC-23). */
export type SessionControl = {
  pause: (sessionId: string) => Promise<void>
  continue: (sessionId: string) => Promise<void>
  stop: (sessionId: string) => Promise<void>
}

/** A partial bearings change, or a function from the current state to one (applied under the store lock). */
export type StatePatch =
  | Partial<Session['state']>
  | ((state: Session['state']) => Partial<Session['state']>)

export type ToolDefinition<I extends z.ZodType = z.ZodType> = {
  manifest: ToolManifest
  input: I
  run: (input: z.output<I>, ctx: ToolContext) => Promise<ToolOutcome>
}

/** One folder under `src/main/tools/packs/<id>/` exports one of these as `pack`. */
export type PackDefinition = {
  manifest: PackManifest
  /** Internal specialised guidance, returned with the pack's first tool load (ADR 0021). */
  skill: string
  tools: ToolDefinition[]
  /** Long-running work this pack can queue. */
  runners?: JobRunner[]
}

export type JobSpec = {
  sessionId: string
  lane: JobLane
  kind: string
  payload: unknown
  label: string
  waitedOn: boolean
}

export type JobRunContext = {
  job: Job
  signal: AbortSignal
  sessionDir: string
  dataDir: string
  outputs: OutputStore
  elements: ElementResolver
  modulePath: (moduleId: string) => Promise<string | undefined>
  /** Reports step text and progress to the queue sheet. */
  report: (update: { step?: string; progress?: number }) => void
  /** True once the user paused this job's chat or the queue; a resumable runner throws `JobPaused` at its next part boundary (spec 054 AC-21). */
  pauseRequested?: () => boolean
  /** The id of the first job of a retry chain: stable across automatic re-runs, so a runner can reuse one scratch folder (spec 054 AC-13). */
  rootJobId?: string
}

export type JobResult = { summary: string; handles: { outputId: string; versionId: string }[] }

/** Does the work of one job kind. Payload is validated by `payload` before `run`. */
export type JobRunner<P extends z.ZodType = z.ZodType> = {
  kind: string
  lane: JobLane
  payload: P
  /** Safe to re-run after a break: keeps checkpoints and skips finished parts (spec 054 AC-13). */
  resumable?: boolean
  run: (payload: z.output<P>, ctx: JobRunContext) => Promise<JobResult>
}

/**
 * Lets a tool with a concrete input schema sit in `PackDefinition.tools`. Safe because the dispatcher
 * parses input with `def.input` before `run`.
 */
export const defineTool = <I extends z.ZodType>(def: ToolDefinition<I>): ToolDefinition =>
  def as unknown as ToolDefinition

export const defineRunner = <P extends z.ZodType>(runner: JobRunner<P>): JobRunner =>
  runner as unknown as JobRunner
