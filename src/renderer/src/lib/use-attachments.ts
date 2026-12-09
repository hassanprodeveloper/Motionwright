import { useCallback, useRef, useState } from 'react'
import type { AttachBatch, AttachmentRef } from '@shared/attachments'
import { screenFiles } from './attach-view'
import { emptyAttach, mergeBatch, withoutItem } from './attach-state'
import type { AttachState } from './attach-state'
import { invoke } from './ipc'
import { errorMessage } from './screen-state'

/** The images waiting to be sent with the next message of one chat (staged in main, spec 026). */
export function useAttachments(generationId: string) {
  const [state, setState] = useState<AttachState>(emptyAttach)
  const count = useRef(0)
  const apply = useCallback((batch: AttachBatch, extra: string[] = []) => {
    setState((s) => {
      const next = mergeBatch(s, batch, extra)
      count.current = next.items.length
      return next
    })
  }, [])
  const fail = useCallback((e: unknown) => {
    setState((s) => ({ ...s, problems: [errorMessage(e)] }))
  }, [])

  /** Pasted or dropped files: checked here for a quick message, then checked again by main on the bytes. */
  const addFiles = useCallback(
    async (files: readonly File[], source: 'paste' | 'drop' | 'upload') => {
      const { accepted, problems } = screenFiles(files, count.current)
      const batch: AttachBatch = { added: [], rejected: [] }
      try {
        for (const file of accepted) {
          const data = new Uint8Array(await file.arrayBuffer())
          const one = await invoke('attachments:add', {
            id: generationId,
            name: file.name,
            data,
            source,
          })
          batch.added.push(...one.added)
          batch.rejected.push(...one.rejected)
        }
        apply(batch, problems)
      } catch (e) {
        fail(e)
      }
    },
    [apply, fail, generationId],
  )
  const pick = useCallback(async () => {
    try {
      apply(await invoke('attachments:pick', { id: generationId }))
    } catch (e) {
      fail(e)
    }
  }, [apply, fail, generationId])
  const addFromLibrary = useCallback(
    async (mediaIds: string[]) => {
      try {
        apply(await invoke('attachments:fromLibrary', { id: generationId, mediaIds }))
      } catch (e) {
        fail(e)
      }
    },
    [apply, fail, generationId],
  )
  const remove = useCallback(
    (attachmentId: string) => {
      setState((s) => {
        const next = withoutItem(s, attachmentId)
        count.current = next.items.length
        return next
      })
      void invoke('attachments:discard', { id: generationId, attachmentId }).catch(() => undefined)
    },
    [generationId],
  )
  /** After a send: the images now belong to the message. */
  const clear = useCallback(() => {
    count.current = 0
    setState(emptyAttach)
  }, [])
  /** Puts images back into the strip (a queued message taken back for editing). */
  const restore = useCallback((refs: readonly AttachmentRef[]) => {
    setState((s) => {
      const items = [...s.items, ...refs.filter((r) => !s.items.some((i) => i.id === r.id))]
      count.current = items.length
      return { items, problems: [] }
    })
  }, [])
  return {
    ...state,
    ids: state.items.map((a) => a.id),
    count: state.items.length,
    addFiles,
    pick,
    addFromLibrary,
    remove,
    clear,
    restore,
    report: (message: string) => setState((s) => ({ ...s, problems: [message] })),
    dismissProblems: () => setState((s) => ({ ...s, problems: [] })),
  }
}
export type Attachments = ReturnType<typeof useAttachments>
