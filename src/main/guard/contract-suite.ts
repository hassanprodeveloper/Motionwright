import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { Finding } from '@shared/checks'
import type { DesignGuard, GuardRequest } from './port'

export type GuardCase = { guard: DesignGuard; compositionDir: string }

export type GuardFactories = {
  /** A guard and a composition it finds nothing wrong with. */
  clean: () => Promise<GuardCase>
  /** A guard and a composition with at least one error finding. */
  flagged: () => Promise<GuardCase>
}

export const request = (compositionDir: string): GuardRequest => ({
  compositionDir,
  canvas: { width: 1080, height: 1920 },
  kind: 'video',
})

const snapshot = async (dir: string): Promise<string[]> =>
  Promise.all(
    (await readdir(dir)).sort().map(async (f) => `${f}:${await readFile(join(dir, f), 'utf8')}`),
  )

/** The contract every DesignGuard adapter must pass (ADR 0003: one contract test per capability). */
export function runGuardContract(name: string, make: GuardFactories): void {
  describe(`DesignGuard contract: ${name}`, () => {
    it('finds nothing in a clean composition', async () => {
      const { guard, compositionDir } = await make.clean()
      expect(await guard.check(request(compositionDir))).toEqual([])
    })

    it('reports valid error or warning findings for a flawed composition', async () => {
      const { guard, compositionDir } = await make.flagged()
      const findings = await guard.check(request(compositionDir))
      expect(findings.some((f) => f.severity === 'error')).toBe(true)
      for (const f of findings) expect(Finding.safeParse(f).success).toBe(true)
    })

    it('never changes the composition', async () => {
      const { guard, compositionDir } = await make.flagged()
      const before = await snapshot(compositionDir)
      await guard.check(request(compositionDir))
      expect(await snapshot(compositionDir)).toEqual(before)
    })
  })
}
