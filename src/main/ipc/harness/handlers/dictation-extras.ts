import { NotBuiltYetError } from '../register'
import type { HandlerGroup } from '.'
import { dictationExtrasContract } from '@shared/ipc/harness/contract-dictation-extras'

/** AI cleanup and cloud key channels (spec 057 slices 5 and 6). */
export const dictationExtrasHandlers = (): HandlerGroup =>
  Object.fromEntries(
    Object.keys(dictationExtrasContract).map((channel) => [
      channel,
      () => {
        throw new NotBuiltYetError(channel)
      },
    ]),
  )
