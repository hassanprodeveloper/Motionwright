import type { z } from 'zod'
import type { PackManifest, ToolManifest, ToolOutcome } from '@shared/tools/manifest'
import type { ChatBlock } from '@shared/chat-blocks'
import type { Job, JobLane } from '@shared/jobs'
import type { Session } from '@shared/sessions'
import type { OutputStore } from '../harness/ports'

/** What a tool may use while it runs. Everything a tool touches goes through here, so tests can fake it. */
export type ToolContext = {
  session: Session
  /** `<data>/sessions/<id>`; tools write only inside it. */
  sessionDir: string
  signal: AbortSignal
  /** Adds a block to the chat (questions card, plan, note). Returns the block id. */
  emit: (block: ChatBlock) => Promise<string>
  /** Changes the bearings (brief, plan, notes, brand kit). */
  updateState: (patch: Partial<Session['state']>) => Promise<Session>
  outputs: OutputStore
  enqueue: (spec: JobSpec) => Promise<{ jobId: string; position: number }>
}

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
  outputs: OutputStore
  /** Reports step text and progress to the queue sheet. */
  report: (update: { step?: string; progress?: number }) => void
}

/** Does the work of one job kind. Payload is validated by `payload` before `run`. */
export type JobRunner<P extends z.ZodType = z.ZodType> = {
  kind: string
  lane: JobLane
  payload: P
  run: (payload: z.output<P>, ctx: JobRunContext) => Promise<{ summary: string; handles: { outputId: string; versionId: string }[] }>
}
