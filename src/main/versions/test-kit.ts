import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { GenerationSettings } from '@shared/generation'
import { createVersionStore } from './store'
import type { VersionStore } from './store'

export const settings = GenerationSettings.parse({ kind: 'video', destination: 'youtube-video' })
export const id = 'g1'

/** A version store over a fresh temporary folder, with a v1 composition on disk. */
export async function makeKit(prefix: string) {
  const root = await mkdtemp(join(tmpdir(), prefix))
  const store: VersionStore = createVersionStore((g) => join(root, g))
  await mkdir(store.compositionDir(id), { recursive: true })
  await writeFile(join(store.compositionDir(id), 'index.html'), '<p>v1</p>')
  /** A fake rendered file in the temporary render folder. */
  const rendered = async (name: string, text: string): Promise<string> => {
    const dir = store.tempDir(id, 'job1')
    await mkdir(dir, { recursive: true })
    const file = join(dir, name)
    await writeFile(file, text)
    return file
  }
  return { root, store, rendered }
}
