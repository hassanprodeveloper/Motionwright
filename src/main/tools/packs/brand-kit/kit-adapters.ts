import { readFile } from 'node:fs/promises'
import { BrandKit } from '@shared/brand-kit'
import type { BrandVoice } from '@shared/brand-voice'
import type { Output } from '@shared/outputs'
import type { OutputStore } from '../../../harness/ports'
import { createBrandKitStore } from './kit-files'
import { kitText } from './kit-text'

/** The file name of a kit snapshot inside a `brand-kit` output version. */
export const KIT_SNAPSHOT = 'kit.json'

/**
 * Rollback hook for W7's OutputService (lead decision): after an output of kind `brand-kit` is rolled back,
 * read the now-current version's `kit.json` (via `outputs.absolutePath`), and write it to
 * `<data>/kits/<id>.json` with `version = max(saved, snapshot) + 1` and updatedAt now (history only grows).
 * Not a brand-kit output, or no kit.json → throws a plain error.
 */
export const restoreKit =
  (dataDir: string, outputs: Pick<OutputStore, 'absolutePath'>) =>
  async (output: Output): Promise<void> => {
    if (output.kind !== 'brand-kit') {
      throw new Error(`Only brand-kit outputs restore a kit; this output is ${output.kind}.`)
    }
    const version = output.versions.find((v) => v.id === output.current)
    const rel = version?.files.find((f) => f.endsWith(KIT_SNAPSHOT))
    if (!rel) throw new Error(`The current version of "${output.title}" has no ${KIT_SNAPSHOT}.`)
    const text = await readFile(outputs.absolutePath(output.sessionId, output.id, rel), 'utf8')
    const parsed = BrandKit.safeParse(JSON.parse(text))
    if (!parsed.success)
      throw new Error(`The ${KIT_SNAPSHOT} of "${output.title}" is not a valid kit.`)
    await createBrandKitStore(dataDir).restore(parsed.data)
  }

/**
 * Adapter for W1's bearings: the kit text (`kitText`) for `state.brandKitId`, or undefined when the kit is
 * gone (the bearings then say no kit is applied).
 */
export const brandSummary =
  (dataDir: string) =>
  async (brandKitId: string): Promise<string | undefined> => {
    const kit = await createBrandKitStore(dataDir).get(brandKitId)
    return kit ? kitText(kit) : undefined
  }

/** Adapter for W6's audio tools: the kit's default narrator, or undefined when the kit is gone or has none. */
export const brandVoice =
  (dataDir: string) =>
  async (brandKitId: string): Promise<BrandVoice | undefined> =>
    (await createBrandKitStore(dataDir).get(brandKitId))?.voice
