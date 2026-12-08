import { chmod, mkdir, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'
import extract from 'extract-zip'

export type InstallInput = {
  toolsDir: string
  id: string
  version: string
  archivePath: string
  archive: 'zip' | 'tar.xz' | 'none'
  /** Executable's path inside the extracted folder (for `none`, the file name to use). */
  binPath: string
}

/** Unpacks into `<tools>/<id>/<version>` via a temp folder, so a failure never leaves a half install. */
export async function installArchive(input: InstallInput): Promise<string> {
  const { toolsDir, id, version, archivePath, archive, binPath } = input
  if (archive === 'tar.xz') throw new Error('The tar.xz archive type is not supported yet')
  const final = join(toolsDir, id, version)
  const temp = `${final}.installing`
  await rm(temp, { recursive: true, force: true })
  await mkdir(temp, { recursive: true })
  try {
    if (archive === 'zip') await extract(archivePath, { dir: temp })
    else await rename(archivePath, join(temp, binPath))
    await rm(final, { recursive: true, force: true })
    await rename(temp, final)
  } catch (error) {
    await rm(temp, { recursive: true, force: true })
    throw error
  }
  const bin = join(final, binPath)
  if (process.platform !== 'win32') await chmod(bin, 0o755)
  return bin
}
