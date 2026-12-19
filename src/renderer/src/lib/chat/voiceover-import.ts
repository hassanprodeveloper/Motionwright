import type { ImportBatch } from '@shared/assets/library'
import type { ComposerDraft } from './composer'
import { withVoiceImport } from './composer-actions'

/** Spec 064: runs `elements:import` for a voice (the native file dialog) and applies the result to the draft. */
export async function importVoiceover(
  draft: ComposerDraft,
  pick: (input: { kind: 'voice' }) => Promise<ImportBatch>,
): Promise<{ draft: ComposerDraft; problem?: string }> {
  try {
    return withVoiceImport(draft, await pick({ kind: 'voice' }))
  } catch (e) {
    return { draft, problem: e instanceof Error ? e.message : 'The file could not be imported.' }
  }
}

type Bytes = Uint8Array<ArrayBuffer>
type DroppedFile = { name: string; data: Bytes }

/**
 * Spec 064: dropped files; the first one is added with `elements:add` (main checks the bytes, never the name)
 * and applied like a picked file. More than one file says that only the first is used.
 */
export async function dropVoiceover(
  draft: ComposerDraft,
  files: readonly DroppedFile[],
  add: (input: { kind: 'voice'; name: string; data: Bytes }) => Promise<ImportBatch>,
): Promise<{ draft: ComposerDraft; problem?: string }> {
  const first = files[0]
  if (!first) return { draft }
  try {
    const next = withVoiceImport(
      draft,
      await add({ kind: 'voice', name: first.name, data: first.data }),
    )
    const extra =
      files.length > 1 && !next.problem
        ? { problem: `One voiceover per message: using "${first.name}".` }
        : {}
    return { ...next, ...extra }
  } catch (e) {
    return { draft, problem: e instanceof Error ? e.message : 'The file could not be imported.' }
  }
}
