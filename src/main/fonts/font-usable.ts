import { notInstalledMessage } from '@shared/fonts'
import type { FontCandidate, FontCheck } from '@shared/fonts'

export type FontFacts = {
  /** The stored font file for a family, if any (an own file or a downloaded catalogue font). */
  embedded: (family: string) => Promise<FontCandidate | undefined>
  /** True when the family is installed on this computer. */
  isInstalled: (family: string) => Promise<boolean>
}

/**
 * Decides whether a family can be used in a video (spec 057): `embedded` (a font element holds the file),
 * `installed` (found in the system list), or `unusable` with the message the user sees. No network.
 */
export async function checkFont(rawFamily: string, facts: FontFacts): Promise<FontCheck> {
  const family = rawFamily.trim()
  const file = await facts.embedded(family)
  if (file) return { family: file.family, state: 'embedded', origin: file.origin, elementId: file.id }
  if (await facts.isInstalled(family)) return { family, state: 'installed' }
  return { family, state: 'unusable', message: notInstalledMessage(family) }
}
