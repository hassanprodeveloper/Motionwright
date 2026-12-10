import type { z } from 'zod'
import type { HarnessContract, harnessEvents } from '@shared/ipc/harness/contract'

export type HarnessChannel = keyof HarnessContract
export type HarnessInput<C extends HarnessChannel> = z.input<HarnessContract[C]['input']>
export type HarnessOutput<C extends HarnessChannel> = z.output<HarnessContract[C]['output']>
export type HarnessEvent = keyof typeof harnessEvents
export type HarnessEventPayload<E extends HarnessEvent> = z.output<(typeof harnessEvents)[E]>

type Bridge = {
  invoke: (channel: string, input?: unknown) => Promise<unknown>
  on: (event: string, listener: (payload: unknown) => void) => () => void
}
// Until Phase 0 step 5 (BUILD-PLAN) `window.api` is typed on the old contract; the harness preload has the same shape.
const bridge = (): Bridge => window.api as unknown as Bridge

/** Typed call into the harness IPC. Replaced by `lib/ipc.ts` on the harness contract in Phase 0 step 5 (BUILD-PLAN). */
export function invokeHarness<C extends HarnessChannel>(
  channel: C,
  input?: HarnessInput<C>,
): Promise<HarnessOutput<C>> {
  return bridge().invoke(channel, input) as Promise<HarnessOutput<C>>
}

export function onHarnessEvent<E extends HarnessEvent>(
  event: E,
  listener: (payload: HarnessEventPayload<E>) => void,
): () => void {
  return bridge().on(event, (payload) => listener(payload as HarnessEventPayload<E>))
}
