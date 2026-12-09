import type { Generation } from '@shared/generation'
import { describeChoices, displayName, emptyChoices } from '../library/choices'
import type { AudioChoices } from '../library/choices'
import { readPreset } from '../presets/snapshot'
import { readAppliedBrief } from '../brief/apply'
import { brandBlock } from '../brand/context'
import { readSnapshot } from '../brand/snapshot'
import { buildContext } from '../generations/context'
import { styleGuide } from '../knowledge'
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
  choices: AudioChoices = emptyChoices,
  research?: { enabled: boolean; recentQueries: readonly string[] },
  platformGuidance?: string,
  collectionName?: string,
): Promise<string> {
  const id = generation.id
  const all = await versions.list(id)
  const settings = await store.readSettings(id)
  const brand = await readSnapshot(store.folder(id))
  return buildContext({
    generation,
    settings,
    styleGuide: settings.style ? styleGuide(settings.style) : undefined,
    brand: brand ? brandBlock(brand) : undefined,
    ...(collectionName ? { collectionName } : {}),
    brief: await store.readBrief(id),
    designBrief: await readAppliedBrief(store.folder(id)),
    decisions: await store.readDecisions(id),
    feedback: await store.readFeedback(id),
    audioNames: {
      voice: displayName(choices, 'voice', settings.voice),
      music: displayName(choices, 'music', settings.music),
    },
    ...(research ? { researchOn: research.enabled, recentQueries: research.recentQueries } : {}),
    platformGuidance,
    audioChoices: generation.kind === 'video' ? describeChoices(choices) : undefined,
    preset: await readPreset(store.folder(id), generation.destination),
    versions: all,
    composition:
      isNewSession && all.length ? await compositionText(versions.compositionDir(id)) : undefined,
  })
}
