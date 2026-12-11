import type { Availability, Requirement } from '@shared/tools/manifest'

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
const FIX: Record<Requirement['kind'], (id: string) => string> = {
  module: (id) => `Install ${id} in Settings → Modules.`,
  setting: (id) => `Turn on ${id} in Settings.`,
  credential: (id) => `Add your ${id} key in Settings.`,
}

export function createRequirementChecker(probes: RequirementProbes): RequirementChecker {
  return {
    check: async (req) => {
      const met = await Promise.resolve()
        .then(() => probes[req.kind](req.id))
        .catch(() => false)
      return met ? { met: true } : { met: false, fix: FIX[req.kind](req.id) }
    },
  }
}

/**
 * Availability of a set of requirements (pack's + tool's, duplicates once): `ready`, or `missing` with
 * every unmet requirement and the fixes joined by a space.
 */
export async function availabilityOf(
  checker: RequirementChecker,
  requires: readonly Requirement[],
): Promise<Availability> {
  const unique = new Map(requires.map((r) => [`${r.kind}:${r.id}`, r]))
  const results = await Promise.all(
    [...unique.values()].map(async (req) => ({ req, res: await checker.check(req) })),
  )
  const missing: Requirement[] = []
  const fixes: string[] = []
  for (const { req, res } of results) {
    if (res.met) continue
    missing.push(req)
    fixes.push(res.fix)
  }
  return missing.length > 0
    ? { state: 'missing', missing, fix: fixes.join(' ') }
    : { state: 'ready' }
}
