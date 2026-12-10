import { z } from 'zod'
import type { HarnessContract } from '@shared/ipc/harness/contract'

export type HarnessChannel = keyof HarnessContract
/** What a handler receives: the parsed input (defaults applied). */
export type HandlerInput<C extends HarnessChannel> = z.output<HarnessContract[C]['input']>
/** What a handler returns before the output schema parses it. */
export type HandlerOutput<C extends HarnessChannel> = z.input<HarnessContract[C]['output']>

export type HarnessHandlers = {
  [C in HarnessChannel]: (input: HandlerInput<C>) => HandlerOutput<C> | Promise<HandlerOutput<C>>
}

/** The part of `ipcMain` the registry uses, so tests pass a fake. */
export type IpcMainLike = {
  handle: (channel: string, listener: (event: unknown, raw: unknown) => Promise<unknown>) => void
}

/** Decides from the calling frame's URL whether a call may run (security review L5). */
export type SenderCheck = (frameUrl: string) => boolean

/** `event.senderFrame.url` of an Electron invoke event; empty when missing, so it is never trusted. */
export const senderUrl = (event: unknown): string => {
  const frame = (event as { senderFrame?: { url?: unknown } } | null)?.senderFrame
  return typeof frame?.url === 'string' ? frame.url : ''
}

export type ContractEntry = { input: z.ZodType; output: z.ZodType }

/** Any handler map keyed by channel; the contract's schemas guard both ends. */
export type LooseHandlers = { [channel: string]: ((input: never) => unknown) | undefined }

/** Thrown by the Phase 0 filler for a channel whose workstream has not built its handler yet. */
export class NotBuiltYetError extends Error {
  constructor(readonly channel: string) {
    super(`Not built yet: ${channel}`)
    this.name = 'NotBuiltYetError'
  }
}

const parse = (schema: z.ZodType, raw: unknown, what: string): unknown => {
  const result = schema.safeParse(raw)
  if (!result.success) throw new Error(`${what}: ${z.prettifyError(result.error)}`)
  return result.data
}

/**
 * Registers every channel of `contract`. Input is parsed before the handler runs and the result is
 * parsed with the output schema. A channel without a handler rejects with `NotBuiltYetError`.
 */
export function registerChannels(
  ipc: IpcMainLike,
  contract: Record<string, ContractEntry>,
  handlers: LooseHandlers,
  trusted?: SenderCheck,
): void {
  for (const [channel, { input, output }] of Object.entries(contract)) {
    const handler = handlers[channel] as ((arg: unknown) => unknown) | undefined
    ipc.handle(channel, async (event, raw) => {
      if (trusted && !trusted(senderUrl(event))) throw new Error('Untrusted sender.')
      if (!handler) throw new NotBuiltYetError(channel)
      const parsed = parse(input, raw, `Invalid input for ${channel}`)
      return parse(output, await handler(parsed), `Invalid output from ${channel}`)
    })
  }
}

/**
 * AC-29 (built in Phase 0): registers the harness channels with validation; channels without a
 * handler get the "not built yet" filler. `composeHandlers` (P1-13) replaces that filler.
 */
export function registerHarnessIpc(
  ipc: IpcMainLike,
  contract: Record<string, ContractEntry>,
  handlers: Partial<HarnessHandlers>,
  trusted?: SenderCheck,
): void {
  registerChannels(ipc, contract, handlers, trusted)
}
