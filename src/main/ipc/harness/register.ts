import type { z } from 'zod'
import type { HarnessContract } from '@shared/ipc/harness/contract'
import { notImplemented } from '../../harness/not-implemented'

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

export type ContractEntry = { input: z.ZodType; output: z.ZodType }

/**
 * AC-29 (built in Phase 0, BUILD-PLAN step 4): registers each channel of `contract` that has a handler.
 * Input is parsed before the handler runs; a bad input rejects with "Invalid input for <channel>: …"
 * and the handler is not called. The result is parsed with the output schema; a bad result rejects
 * with "Invalid output from <channel>: …". Phase 0 also fills channels without a handler with a
 * "not built yet" error (its own filler); `composeHandlers` (P1-13) replaces that filler.
 */
export function registerHarnessIpc(
  ipc: IpcMainLike,
  contract: Record<string, ContractEntry>,
  handlers: Partial<HarnessHandlers>,
): void {
  return notImplemented(
    `registerHarnessIpc(${typeof ipc}, ${Object.keys(contract).length}, ${Object.keys(handlers).length})`,
  )
}
