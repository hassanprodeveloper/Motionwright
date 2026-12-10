import type { Availability, Requirement } from '@shared/tools/manifest'
import { notImplemented } from '../../harness/not-implemented'

/** Answers whether one requirement is met on this machine right now. */
export type RequirementChecker = {
  check: (req: Requirement) => Promise<{ met: true } | { met: false; fix: string }>
}

/** Probes into the rest of the app; wired in Phase 2 from the modules service and settings store. */
export type RequirementProbes = {
  /** A module (Chrome, ffmpeg, speech runtime) is installed and healthy. */
  module: (id: string) => Promise<boolean>
  /** A boolean setting is on; W4 maps ids to settings keys (`research` → `research.enabled`). */
  setting: (id: string) => Promise<boolean>
  /** A credential is stored. No pack needs one in v1 (paid packs later). */
  credential: (id: string) => Promise<boolean>
}

/**
 * Checker from probes. Fix text per kind, plain and actionable:
 * module → `Install <id> in Settings → Modules.`; setting → `Turn on <id> in Settings.`;
 * credential → `Add your <id> key in Settings.` A probe that throws counts as not met.
 */
export function createRequirementChecker(probes: RequirementProbes): RequirementChecker {
  void probes
  return notImplemented('createRequirementChecker')
}

/**
 * Availability of a set of requirements (pack's + tool's, duplicates once): `ready`, or `missing` with
 * every unmet requirement and the fixes joined by a space.
 */
export async function availabilityOf(
  checker: RequirementChecker,
  requires: readonly Requirement[],
): Promise<Availability> {
  void checker
  void requires
  return notImplemented('availabilityOf')
}
