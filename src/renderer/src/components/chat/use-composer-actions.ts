import type { Dispatch, SetStateAction } from 'react'
import type { AttachmentRef } from '@shared/attachments'
import type { ComposerDraft } from '../../lib/chat/composer'
import { withPicked } from '../../lib/chat/composer-actions'
import { importVoiceover } from '../../lib/chat/voiceover-import'
import { invoke } from '../../lib/ipc'
import { errorMessage } from '../../lib/screen-state'

type Args = {
  draft: ComposerDraft
  sessionId: string | undefined
  onDraftChange: (draft: ComposerDraft) => void
  setPicked: Dispatch<SetStateAction<AttachmentRef[]>>
  setProblem: (message: string | null) => void
}

/** The composer's three actions: pick images, import a voiceover (spec 064) and remove an attachment. */
export function useComposerActions(a: Args): {
  attach: () => void
  addVoiceover: () => void
  detach: (id: string) => void
} {
  const { draft, sessionId, onDraftChange, setPicked, setProblem } = a
  return {
    attach: () => {
      if (!sessionId) return
      setProblem(null)
      invoke('attachments:pick', { sessionId }).then(
        (batch) => {
          const next = withPicked(draft, batch)
          setPicked((p) => [...p, ...batch.added])
          onDraftChange(next.draft)
          if (next.problem) setProblem(next.problem)
        },
        (e: unknown) => setProblem(errorMessage(e)),
      )
    },
    addVoiceover: () => {
      setProblem(null)
      void importVoiceover(draft, (i) => invoke('elements:import', i)).then((next) => {
        onDraftChange(next.draft)
        if (next.problem) setProblem(next.problem)
      })
    },
    detach: (id) => {
      onDraftChange({ ...draft, attachmentIds: draft.attachmentIds.filter((x) => x !== id) })
      if (sessionId) {
        invoke('attachments:discard', { sessionId, attachmentId: id }).catch(() => undefined)
      }
    },
  }
}
