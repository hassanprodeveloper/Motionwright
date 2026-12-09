import { readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Checks } from '@shared/checks'
import type { GenerationSettings } from '@shared/generation'
import { Version } from '@shared/version'
import type { AudioNames, VersionDetail } from '@shared/version'
import { adoptVersion } from './adopt'
import { clearVersionHistory } from './clear-history'
import { readDetail } from './detail'
import { saveStillVersion } from './save-still'
import type { SaveStillInput } from './save-still'
import { rollbackVersions } from './rollback'
import { oneLine, place, saveDraftVersion } from './save-draft'

export type VersionStore = {
  compositionDir: (generationId: string) => string
  /** Where a render writes before it is a version. Removed after success, kept on failure for diagnosis. */
  tempDir: (generationId: string, jobId: string) => string
  cleanTemp: (generationId: string, jobId: string) => Promise<void>
  /** Removes every leftover temporary render, for example after the app closed mid-render. */
  cleanAllTemp: (generationId: string) => Promise<void>
  /** Every version, newest first. */
  list: (generationId: string) => Promise<Version[]>
  /** The current version is always the highest number. */
  current: (generationId: string) => Promise<Version | undefined>
  get: (generationId: string, versionId: string) => Promise<Version | undefined>
  /** The settings snapshot and files of a version. Throws when the version does not exist. */
  detail: (generationId: string, versionId: string) => Promise<VersionDetail>
  /**
   * Creates v1 as a draft, creates v(N+1) when the current version is final, or replaces a draft in place.
   * A finished version is never overwritten.
   */
  saveDraft: (input: {
    generationId: string
    rendered: string
    settings: GenerationSettings
    brief: string
    request?: string
    checks?: Checks
    /** Display names of the chosen voice and music, kept with the version. */
    audioNames?: AudioNames
    /** Make the next version even when the latest is a draft; nothing is overwritten. */
    newVersion?: boolean
  }) => Promise<Version>
  saveFinal: (input: { generationId: string; rendered: string }) => Promise<Version>
  /** Saves an image, slider or PDF straight as the next final version (spec 009: stills have no draft). */
  saveStill: (input: SaveStillInput) => Promise<Version>
  /**
   * Makes version `to` current: newer versions go to the trash, and the composition, brief and editable
   * settings come back from `to`. Kind and destination never change. Returns the removed ids, newest first.
   */
  rollback: (input: { generationId: string; to: string }) => Promise<string[]>
  /**
   * Permanently deletes every version except the current one and empties the version trash. The next
   * version still takes the number after the highest remaining one. Returns the removed ids, newest first.
   */
  clearHistory: (generationId: string) => Promise<string[]>
  /**
   * Makes the current (highest) version's composition, brief and editable settings the working copy again,
   * for example after trashed versions came back. Does nothing when there is no version.
   */
  adoptCurrent: (generationId: string) => Promise<void>
}

/** Version folders (ADR 0010): `<generation>/versions/vN/{draft.mp4, output.mp4, composition/, settings.json, brief.md, version.json}`. */
export function createVersionStore(folder: (generationId: string) => string): VersionStore {
  const dir = (g: string, v: string): string => join(folder(g), 'versions', v)
  const rel = (v: string, name: string): string => `versions/${v}/${name}`
  const writeRecord = (g: string, v: Version): Promise<void> =>
    writeFile(join(dir(g, v.id), 'version.json'), JSON.stringify(Version.parse(v), null, 2))

  const get = async (g: string, v: string): Promise<Version | undefined> => {
    try {
      return Version.parse(JSON.parse(await readFile(join(dir(g, v), 'version.json'), 'utf8')))
    } catch {
      return undefined
    }
  }
  const list = async (g: string): Promise<Version[]> => {
    const names = await readdir(join(folder(g), 'versions')).catch(() => [] as string[])
    const found = await Promise.all(
      names.filter((n) => /^v[1-9]\d*$/.test(n)).map((n) => get(g, n)),
    )
    return found.filter((v): v is Version => v !== undefined).sort((a, b) => b.number - a.number)
  }
  const current = async (g: string): Promise<Version | undefined> => (await list(g))[0]

  return {
    compositionDir: (g) => join(folder(g), 'composition'),
    tempDir: (g, job) => join(folder(g), '.render', job),
    cleanTemp: (g, job) => rm(join(folder(g), '.render', job), { recursive: true, force: true }),
    cleanAllTemp: (g) => rm(join(folder(g), '.render'), { recursive: true, force: true }),
    list,
    current,
    get,
    detail: async (g, v) => {
      if (!(await get(g, v))) throw new Error(`Version ${v} does not exist.`)
      return readDetail(dir(g, v))
    },
    saveDraft: async (input) =>
      saveDraftVersion(
        {
          folder: folder(input.generationId),
          dir: (v) => dir(input.generationId, v),
          latest: await current(input.generationId),
          write: (v) => writeRecord(input.generationId, v),
        },
        input,
      ),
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
    saveStill: async (input) =>
      saveStillVersion(
        {
          folder: folder(input.generationId),
          latest: await current(input.generationId),
          write: (v) => writeRecord(input.generationId, v),
          oneLine,
        },
        input,
      ),
    clearHistory: async (g) =>
      clearVersionHistory(
        folder(g),
        (await list(g)).map((v) => v.id),
      ),
    adoptCurrent: async (g) => {
      const latest = await current(g)
      if (latest) await adoptVersion(folder(g), dir(g, latest.id))
    },
    rollback: async ({ generationId: g, to }) =>
      rollbackVersions(folder(g), dir(g, to), await list(g), to),
  }
}
