import type { Canvas } from '@shared/canvas'
import type { Checks, Finding } from '@shared/checks'
import type { Kind } from '@shared/generation'
import type { DesignGuard } from '../guard/port'
import { runGuards } from '../guard/run'
import { fixRequest, summarizeChecks } from './checks'

type Deps = {
  guards?: readonly DesignGuard[]
  compositionDir: () => string
  /** Kind and canvas of the generation. */
  target: () => Promise<{ kind: Kind; canvas?: Canvas }>
}

export type GuardPass = { block: string } | { checks?: Checks }

const FALLBACK_CANVAS: Canvas = { width: 1920, height: 1080 }

/**
 * The lint-then-fix rule (spec 007) for one turn: the first check with errors blocks the render and asks
 * the agent for one fix pass; every later check lets the render go ahead and only reports what is left.
 * Warnings never block. Without guards there is nothing to check and no summary.
 */
export function createGuardPass(deps: Deps): () => Promise<GuardPass> {
  let asked: Finding[] | undefined
  return async () => {
    if (!deps.guards?.length) return {}
    const { kind, canvas } = await deps.target()
    const { findings, notes } = await runGuards(deps.guards, {
      compositionDir: deps.compositionDir(),
      canvas: canvas ?? FALLBACK_CANVAS,
      kind,
    })
    if (!asked && findings.some((f) => f.severity === 'error')) {
      asked = findings
      return { block: fixRequest(findings) }
    }
    return { checks: summarizeChecks({ before: asked, now: findings, notes }) }
  }
}
