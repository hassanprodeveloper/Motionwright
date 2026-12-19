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
