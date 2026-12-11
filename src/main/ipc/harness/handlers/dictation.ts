import type { DictationService } from '../../../dictation/dictation-service'
import { NotBuiltYetError } from '../register'
import type { HandlerGroup } from '.'
import { dictationContract } from '@shared/ipc/harness/contract-dictation'

/** On-device dictation channels (spec 057); the work is the speech service's. */
const notBuilt = (): HandlerGroup =>
  Object.fromEntries(
    Object.keys(dictationContract).map((channel) => [
      channel,
      () => {
        throw new NotBuiltYetError(channel)
      },
    ]),
  )

export const dictationHandlers = (service?: DictationService): HandlerGroup =>
  service ? live(service) : notBuilt()

const live = (service: DictationService): HandlerGroup => ({
  'dictation:catalog': () => service.catalog(),
  'dictation:modelStates': () => service.modelStates(),
  'dictation:downloadModel': ({ modelId }) => service.downloadModel(modelId),
  'dictation:cancelDownload': ({ modelId }) => service.cancelDownload(modelId),
  'dictation:deleteModel': ({ modelId }) => service.deleteModel(modelId),
  'dictation:micPermission': () => service.micPermission(),
  'dictation:start': (input) => service.start(input),
  'dictation:feed': (input) => service.feed(input),
  'dictation:stop': ({ sessionId }) => service.stop(sessionId),
  'dictation:cancel': ({ sessionId }) => service.cancel(sessionId),
})
