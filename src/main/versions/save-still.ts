import { cp, mkdir, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Checks } from '@shared/checks'
import type { GenerationSettings } from '@shared/generation'
import type { StillKind } from '@shared/still'
import type { Version } from '@shared/version'

export type SaveStillInput = {
  generationId: string
  /** The folder the still exporter wrote into. Its files move into the version. */
  outDir: string
  media: StillKind
  /** Preview images in order (slides, PDF pages, or the one image), relative to `outDir`. */
  files: string[]
  /** The deliverable: output.png, output.pdf, or the first slide. */
  output: string
  settings: GenerationSettings
  brief: string
  request?: string
  checks?: Checks
}

type Deps = {
  folder: string
  /** The newest version, if any. */
  latest: Version | undefined
  write: (v: Version) => Promise<void>
  oneLine: (text: string) => string
}

/**
 * A still has one stage (spec 009): it is saved straight as the next final version. Earlier versions are
 * never touched. The preview image is `draftFile`, the deliverable `outputFile`, all previews `outputFiles`.
 */
export async function saveStillVersion(deps: Deps, input: SaveStillInput): Promise<Version> {
  const number = deps.latest ? deps.latest.number + 1 : 1
  const id = `v${number}`
  const target = join(deps.folder, 'versions', id)
  const rel = (name: string): string => `versions/${id}/${name}`
  await mkdir(target, { recursive: true })
  for (const name of new Set([...input.files, input.output]))
    await rename(join(input.outDir, name), join(target, name))
  await rm(join(target, 'composition'), { recursive: true, force: true })
  await cp(join(deps.folder, 'composition'), join(target, 'composition'), { recursive: true })
  await writeFile(join(target, 'settings.json'), JSON.stringify(input.settings, null, 2))
  await writeFile(join(target, 'brief.md'), input.brief)
  const version: Version = {
    id,
    number,
    stage: 'final',
    createdAt: new Date().toISOString(),
    draftFile: rel(input.files[0]!),
    outputFile: rel(input.output),
    media: input.media,
    outputFiles: input.files.map(rel),
    ...(input.request ? { request: deps.oneLine(input.request) } : {}),
    ...(input.checks ? { checks: input.checks } : {}),
  }
  await deps.write(version)
  return version
}
