import { randomUUID } from 'node:crypto'
import type { Job } from '@shared/jobs'
import type { Output } from '@shared/outputs'
import type { ChatLog } from '../ports'

export type OutputBlocksDeps = {
  chat: Pick<ChatLog, 'add' | 'read'>
  getOutput: (sessionId: string, outputId: string) => Promise<Output | undefined>
  now?: () => number
  newId?: () => string
}

/**
 * When a job fails, posts one `problem` chat block with its error. When a job finishes with outputs, posts one `output` chat block per version it made, so the chat shows the
 * result (an inline preview card) without a trip to the Gallery. A version already in the chat is skipped, so a
 * repeated or replayed `done` change adds nothing. Failures are swallowed: a missing card never fails a job.
 */
export function createOutputBlocks(deps: OutputBlocksDeps): (job: Job) => Promise<void> {
  const now = deps.now ?? Date.now
  const newId = deps.newId ?? randomUUID
  let tail: Promise<void> = Promise.resolve()
  const post = async (job: Job): Promise<void> => {
    const failed = job.status === 'failed' || job.status === 'interrupted'
    const handles = job.status === 'done' ? (job.result?.handles ?? []) : []
    if (handles.length === 0 && !failed) return
    try {
      const { blocks } = await deps.chat.read(job.sessionId)
      if (failed) {
        if (blocks.some((b) => b.type === 'problem' && b.jobId === job.id)) return
        await deps.chat.add(job.sessionId, {
          type: 'problem',
          at: now(),
          id: newId(),
          title: `${job.label} did not finish`,
          detail: job.error ?? 'The job stopped without saying why.',
          jobId: job.id,
          canRetry: true,
        })
        return
      }
      const seen = new Set(
        blocks.flatMap((b) => (b.type === 'output' ? [`${b.outputId}/${b.versionId}`] : [])),
      )
      for (const h of handles) {
        if (seen.has(`${h.outputId}/${h.versionId}`)) continue
        const out = await deps.getOutput(job.sessionId, h.outputId)
        if (!out) continue
        await deps.chat.add(job.sessionId, {
          type: 'output',
          at: now(),
          id: newId(),
          outputId: h.outputId,
          versionId: h.versionId,
          kind: out.kind,
          title: out.title,
        })
        seen.add(`${h.outputId}/${h.versionId}`)
      }
    } catch {
      // The session or output is gone; nothing to show.
    }
  }
  // One at a time, so two quick `done` changes cannot both post the same version.
  return (job) => (tail = tail.then(() => post(job)))
}
