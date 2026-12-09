import type { Finding } from '@shared/checks'
import type { DesignGuard, GuardRequest } from './port'

export type FakeGuardScript =
  Finding[] | ((request: GuardRequest, call: number) => Finding[] | Promise<Finding[]>)

/** Scripted guard for tests and demos. A function script is told which call this is (1, 2, ...). */
export function createFakeGuard(script: FakeGuardScript = [], name = 'fake'): DesignGuard {
  let calls = 0
  return {
    name,
    check: async (request) => {
      calls += 1
      return typeof script === 'function' ? script(request, calls) : script
    },
  }
}
