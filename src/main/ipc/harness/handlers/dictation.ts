import { NotBuiltYetError } from '../register'
import type { HandlerGroup } from '.'
import { dictationContract } from '@shared/ipc/harness/contract-dictation'

/** On-device dictation channels (spec 057). Slice 1 replaces these with the speech service. */
export const dictationHandlers = (): HandlerGroup =>
  Object.fromEntries(
    Object.keys(dictationContract).map((channel) => [
      channel,
      () => {
        throw new NotBuiltYetError(channel)
      },
    ]),
  )
