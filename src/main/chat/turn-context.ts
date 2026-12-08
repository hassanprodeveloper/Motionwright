import type { Generation } from '@shared/generation'
import { canvasOf } from '@shared/canvas'
import { buildContext } from '../generations/context'
import type { GenerationStore } from '../generations/store'
import { compositionText } from '../versions/composition-text'
import type { VersionStore } from '../versions/store'

/**
 * The state the agent receives on every turn. The composition files are added only for a new or rebuilt
 * session, which cannot remember what it wrote (first turn after a roll back, a lost session).
 */
export async function turnContext(
  store: GenerationStore,
  versions: VersionStore,
  generation: Generation,
  isNewSession: boolean,
): Promise<string> {
  const id = generation.id
  const all = await versions.list(id)
  return buildContext({
    generation,
    settings: await store.readSettings(id),
    brief: await store.readBrief(id),
    decisions: await store.readDecisions(id),
    feedback: await store.readFeedback(id),
    canvas: canvasOf(generation.destination),
    versions: all,
    composition:
      isNewSession && all.length ? await compositionText(versions.compositionDir(id)) : undefined,
  })
}
