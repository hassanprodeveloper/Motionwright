import { realpath } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import { OWN_VOICES_DIR } from '../voices/own-store'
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

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** `app-media://own-voice/<uuid>` to `<data>/own-voices/<uuid>.wav`. Only well-formed ids resolve (ADR 0016). */
export async function resolveOwnVoiceFile(dataDir: string, url: URL): Promise<string | undefined> {
  const segments = url.pathname.split('/').slice(1).map(decodeURIComponent)
  const [id] = segments
  if (segments.length !== 1 || !id || !UUID.test(id)) return undefined
  const file = join(dataDir, OWN_VOICES_DIR, `${id}.wav`)
  try {
    return await realpath(file)
  } catch {
    return undefined
  }
}
