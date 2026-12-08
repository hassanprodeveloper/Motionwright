import type { IpcChannel, IpcInput, IpcOutput } from '@shared/ipc/contract'

/** The only way the renderer talks to the main process. Fully typed from the Zod contract. */
export function invoke<C extends IpcChannel>(
  channel: C,
  input?: IpcInput<C>,
): Promise<IpcOutput<C>> {
  return window.api.invoke(channel, input)
}
