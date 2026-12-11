import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import type { Artifact, ModuleManifest } from '@shared/modules'
import type { Run } from '../claude/probe'
import type { downloadFile } from './download'
import { applyExtras, fetchExtras } from './extras'
import { installArchive } from './install'

/** Bytes this machine downloads for the artifact: the archive plus every extra file. */
export const totalBytes = (a: Artifact): number =>
  a.sizeBytes + (a.extras ?? []).reduce((sum, e) => sum + e.sizeBytes, 0)

type Input = {
  manifest: ModuleManifest
  artifact: Artifact
  toolsDir: string
  download: typeof downloadFile
  run: Run
  signal: AbortSignal
  onProgress: (doneBytes: number, totalBytes: number) => void
  onInstalling: () => void
}

/**
 * Downloads (hash-verified), unpacks, places model files and installs wheels; returns the module's executable.
 * Intermediate downloads are removed once installed. Throws with a plain reason on any failure.
 */
export async function installModule(input: Input): Promise<string> {
  const { manifest: m, artifact, toolsDir, download, signal } = input
  const total = totalBytes(artifact)
  const archivePath = join(toolsDir, '_downloads', `${m.id}-${m.version}.${artifact.archive}`)
  const extrasDir = join(toolsDir, '_downloads', `${m.id}-${m.version}`)
  input.onProgress(0, total)
  await download({
    url: artifact.url,
    dest: archivePath,
    sha256: artifact.sha256,
    expectedSize: artifact.sizeBytes,
    signal,
    onProgress: (done) => input.onProgress(Math.min(done, total), total),
  })
  const fetched = await fetchExtras({
    extras: artifact.extras ?? [],
    dir: extrasDir,
    download,
    signal,
    before: artifact.sizeBytes,
    total,
    onProgress: input.onProgress,
  })
  input.onInstalling()
  const binPath = await installArchive({
    toolsDir,
    id: m.id,
    version: m.version,
    archivePath,
    archive: artifact.archive,
    binPath: artifact.binPath,
  })
  await applyExtras({
    fetched,
    moduleDir: join(toolsDir, m.id, m.version),
    bin: binPath,
    run: input.run,
  })
  await rm(archivePath, { force: true })
  await rm(extrasDir, { recursive: true, force: true })
  return binPath
}
