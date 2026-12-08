import { cp, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { GenerationSettings } from '@shared/generation'
import { Version } from '@shared/version'

export type VersionStore = {
  compositionDir: (generationId: string) => string
  /** Where a render writes before it is a version. Removed after success, kept on failure for diagnosis. */
  tempDir: (generationId: string, jobId: string) => string
  cleanTemp: (generationId: string, jobId: string) => Promise<void>
  /** Removes every leftover temporary render, for example after the app closed mid-render. */
  cleanAllTemp: (generationId: string) => Promise<void>
  current: (generationId: string) => Promise<Version | undefined>
  /** Creates v1 as a draft, or replaces the draft in place. A finished version is never overwritten. */
  saveDraft: (input: {
    generationId: string
    rendered: string
    settings: GenerationSettings
    brief: string
  }) => Promise<Version>
  saveFinal: (input: { generationId: string; rendered: string }) => Promise<Version>
}

const FIRST = { id: 'v1', number: 1 } as const

/** Version folders (ADR 0010): `<generation>/versions/vN/{draft.mp4, output.mp4, composition/, settings.json, brief.md, version.json}`. */
export function createVersionStore(folder: (generationId: string) => string): VersionStore {
  const dir = (g: string, v: string): string => join(folder(g), 'versions', v)
  const rel = (v: string, name: string): string => `versions/${v}/${name}`
  const writeRecord = (g: string, v: Version): Promise<void> =>
    writeFile(join(dir(g, v.id), 'version.json'), JSON.stringify(Version.parse(v), null, 2))

  const current = async (g: string): Promise<Version | undefined> => {
    try {
      return Version.parse(
        JSON.parse(await readFile(join(dir(g, FIRST.id), 'version.json'), 'utf8')),
      )
    } catch {
      return undefined
    }
  }
  const place = async (from: string, to: string): Promise<void> => {
    await rm(to, { force: true })
    await rename(from, to)
  }

  return {
    compositionDir: (g) => join(folder(g), 'composition'),
    tempDir: (g, job) => join(folder(g), '.render', job),
    cleanTemp: (g, job) => rm(join(folder(g), '.render', job), { recursive: true, force: true }),
    cleanAllTemp: (g) => rm(join(folder(g), '.render'), { recursive: true, force: true }),
    current,
    saveDraft: async ({ generationId: g, rendered, settings, brief }) => {
      const existing = await current(g)
      if (existing?.stage === 'final')
        throw new Error('This version is already final; changing it creates a new version.')
      const target = dir(g, FIRST.id)
      await mkdir(target, { recursive: true })
      await place(rendered, join(target, 'draft.mp4'))
      await rm(join(target, 'composition'), { recursive: true, force: true })
      await cp(join(folder(g), 'composition'), join(target, 'composition'), { recursive: true })
      await writeFile(join(target, 'settings.json'), JSON.stringify(settings, null, 2))
      await writeFile(join(target, 'brief.md'), brief)
      const version: Version = {
        ...FIRST,
        stage: 'draft',
        createdAt: existing?.createdAt ?? new Date().toISOString(),
        draftFile: rel(FIRST.id, 'draft.mp4'),
      }
      await writeRecord(g, version)
      return version
    },
    saveFinal: async ({ generationId: g, rendered }) => {
      const existing = await current(g)
      if (!existing) throw new Error('There is no draft to finish.')
      await place(rendered, join(dir(g, existing.id), 'output.mp4'))
      const version: Version = {
        ...existing,
        stage: 'final',
        outputFile: rel(existing.id, 'output.mp4'),
      }
      await writeRecord(g, version)
      return version
    },
  }
}
