import type {
  IpcChannel,
  IpcEvent,
  IpcEventPayload,
  IpcInput,
  IpcOutput,
} from '@shared/ipc/contract'

/** The only way the renderer talks to the main process. Fully typed from the Zod contract. */
export function invoke<C extends IpcChannel>(
  channel: C,
  input?: IpcInput<C>,
): Promise<IpcOutput<C>> {
  return window.api.invoke(channel, input)
}

/** Subscribe to a main-to-renderer event. Returns the unsubscribe function. */
export function onEvent<E extends IpcEvent>(
  event: E,
  listener: (payload: IpcEventPayload<E>) => void,
): () => void {
  return window.api.on(event, listener)
}
