import { cp, mkdir, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Checks } from '@shared/checks'
import type { GenerationSettings } from '@shared/generation'
import type { AudioNames, Version } from '@shared/version'

export type SaveDraftInput = {
  generationId: string
  rendered: string
  settings: GenerationSettings
  brief: string
  request?: string
  checks?: Checks
  audioNames?: AudioNames
  /** Always make the next version, even when the latest is a draft (a voiceover refresh never overwrites). */
  newVersion?: boolean
}

export const oneLine = (text: string): string => text.replace(/\s+/g, ' ').trim().slice(0, 200)

/** Moves a rendered file into place, replacing what was there. */
export async function place(from: string, to: string): Promise<void> {
  await rm(to, { force: true })
  await rename(from, to)
}

type Deps = {
  folder: string
  /** The version folder for an id. */
  dir: (versionId: string) => string
  latest: Version | undefined
  write: (v: Version) => Promise<void>
}

/** Creates v1, creates v(N+1) after a final, or replaces a draft in place; see `VersionStore.saveDraft`. */
export async function saveDraftVersion(deps: Deps, input: SaveDraftInput): Promise<Version> {
  const { rendered, settings, brief, request, checks, audioNames } = input
  const { latest } = deps
  const existing = latest?.stage === 'draft' && !input.newVersion ? latest : undefined
  const number = existing?.number ?? (latest ? latest.number + 1 : 1)
  const id = `v${number}`
  const target = deps.dir(id)
  await mkdir(target, { recursive: true })
  await place(rendered, join(target, 'draft.mp4'))
  await rm(join(target, 'composition'), { recursive: true, force: true })
  await cp(join(deps.folder, 'composition'), join(target, 'composition'), { recursive: true })
  await writeFile(join(target, 'settings.json'), JSON.stringify(settings, null, 2))
  await writeFile(join(target, 'brief.md'), brief)
  if (audioNames?.voice || audioNames?.music)
    await writeFile(join(target, 'audio.json'), JSON.stringify(audioNames, null, 2))
  else await rm(join(target, 'audio.json'), { force: true })
  const note = request ? oneLine(request) : existing?.request
  const version: Version = {
    id,
    number,
    stage: 'draft',
    createdAt: existing?.createdAt ?? new Date().toISOString(),
    draftFile: `versions/${id}/draft.mp4`,
    media: 'video',
    ...(note ? { request: note } : {}),
    ...(checks ? { checks } : {}),
  }
  await deps.write(version)
  return version
}
