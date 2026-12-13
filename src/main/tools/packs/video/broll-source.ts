import type { ElementRef } from '@shared/elements'
import type { OutputHandle } from '@shared/tools/manifest'
import type { ElementResolver, OutputStore } from '../../../harness/ports'
import type { FootageSource } from './broll-inputs'

const isHandle = (s: FootageSource): s is OutputHandle => 'outputId' in s

/** Absolute path of the user's footage (an uploaded video element or a video output version), or a plain-words error. */
export async function footagePath(
  deps: { elements: ElementResolver; outputs: Pick<OutputStore, 'get' | 'absolutePath'> },
  sessionId: string,
  source: FootageSource,
  kinds: readonly string[] = ['video'],
): Promise<string> {
  if (!isHandle(source)) {
    const ref: ElementRef = source
    if (!(await deps.elements.get(ref))) throw new Error('That video is not in the library.')
    return deps.elements.resolve(ref)
  }
  const out = await deps.outputs.get(sessionId, source.outputId)
  const version = out?.versions.find((v) => v.id === source.versionId)
  const file = version?.files[0]
  if (!out || !kinds.includes(out.kind) || !file)
    throw new Error(`${source.outputId} is not a ${kinds.join(' or ')} output of this chat.`)
  return deps.outputs.absolutePath(sessionId, out.id, file)
}
