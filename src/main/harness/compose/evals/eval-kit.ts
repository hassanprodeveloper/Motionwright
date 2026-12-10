import type { FakeStep } from '../../../engine/fake'
import { buildKit, until } from '../e2e-kit'

type Kit = Awaited<ReturnType<typeof buildKit>>

/** A `tools_run` step: how the engine calls a loaded harness tool. */
export const run = (name: string, input: unknown): FakeStep => ({
  tool: 'tools_run',
  input: { name, input },
})
export const find = (query: string): FakeStep => ({ tool: 'tools_find', input: { query } })
export const load = (...names: string[]): FakeStep => ({ tool: 'tools_load', input: { names } })

export const PAGE = '<html><body><h1>Big</h1></body></html>'

/** Waits for the resumed turn after a waited job, then for everything to settle. */
export async function finishJobs(kit: Kit, sessionId: string, turns: number): Promise<void> {
  await kit.harness.runner.idle(sessionId)
  await until(async () => kit.fake.turns.length >= turns)
  await kit.harness.runner.idle(sessionId)
  await kit.harness.settled()
}

export { buildKit, until }
