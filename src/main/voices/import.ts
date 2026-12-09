import { mkdir, readFile, rename, rm, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import extract from 'extract-zip'
import { VOICE_SAMPLES } from '@shared/voice-samples'
import type { StateStore } from '../modules/state'
import { VOICE_PACK_BIN, VOICE_PACK_ID, VOICE_PACK_VERSION, voicePackDir } from './pack'
import { listZipEntries } from './zip-entries'

/** Largest pack accepted, as a file and once unpacked. */
export const MAX_PACK_BYTES = 100 * 1024 * 1024

const ALLOWED = new Set([...VOICE_SAMPLES.map((v) => v.file), VOICE_PACK_BIN])
const fail = (why: string): never => {
  throw new Error(`This is not a valid voice pack: ${why}.`)
}

type Input = { zipPath: string; toolsDir: string; state: StateStore; maxBytes?: number }

/**
 * Installs the voice pack from a zip file (spec 038). Every entry is checked from the central directory
 * BEFORE anything is written: only catalogue .wav files and details.md, flat names, within the size cap.
 */
export async function importVoicePack(input: Input): Promise<{ imported: number }> {
  const { zipPath, toolsDir, state, maxBytes = MAX_PACK_BYTES } = input
  if ((await stat(zipPath)).size > maxBytes) throw new Error('The voice pack file is too large.')
  let entries
  try {
    entries = listZipEntries(await readFile(zipPath))
  } catch (e) {
    return fail(e instanceof Error ? e.message : 'unreadable')
  }
  let total = 0
  for (const e of entries) {
    if (!ALLOWED.has(e.name) || e.symlink) fail(`unexpected file "${e.name.slice(0, 60)}"`)
    total += e.size
  }
  if (total > maxBytes) throw new Error('The voice pack is too large once unpacked.')
  const samples = entries.filter((e) => e.name.endsWith('.wav')).length
  if (samples === 0) fail('it has no voice samples')
  if (!entries.some((e) => e.name === VOICE_PACK_BIN)) fail(`${VOICE_PACK_BIN} is missing`)

  const final = voicePackDir(toolsDir)
  const temp = `${final}.importing`
  await rm(temp, { recursive: true, force: true })
  await mkdir(temp, { recursive: true })
  try {
    await extract(zipPath, { dir: temp })
    await rm(final, { recursive: true, force: true })
    await mkdir(dirname(final), { recursive: true })
    await rename(temp, final)
  } catch (error) {
    await rm(temp, { recursive: true, force: true })
    throw error
  }
  await state.setInstalled(VOICE_PACK_ID, {
    version: VOICE_PACK_VERSION,
    binPath: join(final, VOICE_PACK_BIN),
  })
  return { imported: samples }
}
