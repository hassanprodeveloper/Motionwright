import { realpath } from 'node:fs/promises'
import { relative, sep } from 'node:path'
import { samplePath, voicePackDir } from '../voices/pack'

/** `app-media://voice-sample/<catalogue id>` to the installed sample file. Only catalogue ids resolve (ADR 0016). */
export async function resolveVoiceSampleFile(
  toolsDir: string,
  url: URL,
): Promise<string | undefined> {
  const segments = url.pathname.split('/').slice(1).map(decodeURIComponent)
  const [id] = segments
  if (segments.length !== 1 || !id) return undefined
  const wanted = samplePath(toolsDir, id)
  if (!wanted) return undefined
  try {
    const base = await realpath(voicePackDir(toolsDir))
    const real = await realpath(wanted)
    const inside = relative(base, real)
    return inside && !inside.startsWith('..') && !inside.startsWith(sep) ? real : undefined
  } catch {
    return undefined
  }
}
