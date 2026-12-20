import type { DragEvent } from 'react'
import { invoke } from '../../lib/ipc'
import type { ComposerDraft } from '../../lib/chat/composer'
import { dropVoiceover } from '../../lib/chat/voiceover-import'

type Handlers = { onDragOver: (e: DragEvent) => void; onDrop: (e: DragEvent) => void }

/** Spec 064: drop handlers for the composer: an audio file dropped on it becomes the voiceover mention. */
export function voiceoverDropHandlers(
  draft: ComposerDraft,
  onDraftChange: (d: ComposerDraft) => void,
  onProblem: (message: string | null) => void,
): Handlers {
  return {
    onDragOver: (e) => {
      if (e.dataTransfer.types.includes('Files')) e.preventDefault()
    },
    onDrop: (e) => {
      if (e.dataTransfer.files.length === 0) return
      e.preventDefault()
      onProblem(null)
      void Promise.all(
        [...e.dataTransfer.files].map(async (f) => ({
          name: f.name,
          data: new Uint8Array(await f.arrayBuffer()),
        })),
      )
        .then((files) => dropVoiceover(draft, files, (i) => invoke('elements:add', i)))
        .then((next) => {
          onDraftChange(next.draft)
          if (next.problem) onProblem(next.problem)
        })
    },
  }
}
