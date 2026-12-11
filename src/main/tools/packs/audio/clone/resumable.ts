import { CloneError } from './port'
import type { CloneRequest, CloneResult, CloneVoicePort } from './port'

/** Failed runs in a row, without a single new take, before a narration gives up. */
const MAX_STALLED_RUNS = 3

/** One engine run, or up to three runs without progress: the engine keeps finished takes, so a retry makes the rest. */
export async function speakResumable(
  port: CloneVoicePort,
  request: CloneRequest,
): Promise<CloneResult> {
  let stalled = 0
  for (;;) {
    let progressed = false
    try {
      return await port.speak({
        ...request,
        onProgress: (e) => {
          if (!e.reused) progressed = true
          request.onProgress?.(e)
        },
      })
    } catch (error) {
      stalled = progressed ? 1 : stalled + 1
      const retry = error instanceof CloneError && error.code === 'EngineFailed'
      if (!retry || request.signal?.aborted || stalled >= MAX_STALLED_RUNS) throw error
    }
  }
}
