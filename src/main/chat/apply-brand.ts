import type { FormValues } from '@shared/blocks'
import type { BrandKit } from '@shared/brand'
import { brandFromBasics } from '../brand/basics'
import type { Basics } from '../brand/basics'
import type { BrandWiring } from '../brand/port'
import type { GenerationStore } from '../generations/store'
import type { ChatLog } from './log'

/** Gives the generation the brand the basics describe: a saved kit, or its own unsaved copy. */
export async function attachBasics(
  id: string,
  basics: Extract<Basics, { ok: true }>,
  { store, brand }: { store: GenerationStore; brand: BrandWiring },
): Promise<void> {
  if (basics.save) {
    const kit = await brand.createKit(basics.input)
    await store.writeSettings(id, { ...(await store.readSettings(id)), brandKitId: kit.id })
    await brand.attach(id, kit.id)
    return
  }
  const now = new Date().toISOString()
  const draft: BrandKit = {
    ...basics.input,
    id: crypto.randomUUID(),
    logo: null,
    createdAt: now,
    updatedAt: now,
  }
  await brand.attachDraft(id, draft)
}

/**
 * Handles the submitted "brand basics" form. The code validates the values; a bad answer comes back as
 * a form error and the agent is not called. Returns false when the form was refused.
 */
export async function applyBrandBasics(
  id: string,
  formId: string,
  values: FormValues,
  deps: { store: GenerationStore; patch: ChatLog['patch']; brand: BrandWiring },
): Promise<boolean> {
  const { store, patch, brand } = deps
  const basics = brandFromBasics(values)
  if (!basics.ok) {
    await patch(id, formId, { error: basics.error })
    return false
  }
  try {
    await attachBasics(id, basics, { store, brand })
  } catch (error) {
    await patch(id, formId, {
      error: error instanceof Error ? error.message : 'Could not save the brand basics.',
    })
    return false
  }
  await patch(id, formId, { isSubmitted: true, values, error: '' })
  return true
}
