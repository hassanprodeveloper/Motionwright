import type { z } from 'zod'
import type { HarnessContract, harnessEvents } from '@shared/ipc/harness/contract'
import { invoke, onEvent } from '../ipc'

export type HarnessChannel = keyof HarnessContract
export type HarnessInput<C extends HarnessChannel> = z.input<HarnessContract[C]['input']>
export type HarnessOutput<C extends HarnessChannel> = z.output<HarnessContract[C]['output']>
export type HarnessEvent = keyof typeof harnessEvents
export type HarnessEventPayload<E extends HarnessEvent> = z.output<(typeof harnessEvents)[E]>

/**
 * Typed call into the harness IPC. Kept as a thin alias of `lib/ipc.ts` (the preload is on the full
 * contract since Phase 0) because W3's `lib/jobs/use-queue.ts` imports it.
 */
export function invokeHarness<C extends HarnessChannel>(
  channel: C,
  input?: HarnessInput<C>,
): Promise<HarnessOutput<C>> {
  return invoke(channel, input)
}

export function onHarnessEvent<E extends HarnessEvent>(
  event: E,
  listener: (payload: HarnessEventPayload<E>) => void,
): () => void {
  return onEvent(event, listener)
}
