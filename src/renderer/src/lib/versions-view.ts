import type { MessageBlock } from '@shared/blocks'
import { DESTINATIONS } from '@shared/generation'
import type { GenerationSettings } from '@shared/generation'
import type { AudioNames, Version } from '@shared/version'
import { kindLabel } from './start-view'

export type VersionRowView = {
  id: string
  stage: 'Draft' | 'Final'
  time: string
  request: string
  isCurrent: boolean
}

const formatTime = (iso: string): string =>
  new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })

/** Rows for the version drawer, newest first. The newest version is the current one (ADR 0010). */
export function versionRows(versions: readonly Version[]): VersionRowView[] {
  const newest = Math.max(0, ...versions.map((v) => v.number))
  return [...versions]
    .sort((a, b) => b.number - a.number)
    .map((v) => ({
      id: v.id,
      stage: v.stage === 'final' ? 'Final' : 'Draft',
      time: formatTime(v.createdAt),
      request: v.request ?? 'First version',
      isCurrent: v.number === newest,
    }))
}

/** The file a version plays: the final when it exists, else the draft. */
export const playableFile = (v: Pick<Version, 'draftFile' | 'outputFile'>): string =>
  v.outputFile ?? v.draftFile

/** The confirmation for a roll back, naming what will be removed. Undefined when there is nothing to roll back. */
export function rollbackPrompt(
  versions: readonly Version[],
  to: string,
): { title: string; body: string } | undefined {
  const target = versions.find((v) => v.id === to)
  if (!target) return undefined
  const removed = [...versions]
    .filter((v) => v.number > target.number)
    .sort((a, b) => b.number - a.number)
  if (removed.length === 0) return undefined
  return {
    title: `Roll back to ${to}?`,
    body: `${removed.map((v) => v.id).join(', ')} will be removed and moved to the trash. ${to} becomes the current version.`,
  }
}

/** The voice of a snapshot; a removed preset voice says so (spec 038). */
function voiceRow(s: GenerationSettings, names?: AudioNames): string | null {
  if (s.voice) return names?.voice ?? s.voice
  if (!s.removedVoice) return null
  return names?.voice ? `${names.voice} (no longer available)` : 'No longer available'
}

export type SettingRow = { label: string; value: string; isLocked: boolean }

/** The settings snapshot of a version. Kind and destination are shown as locked. */
export function settingsRows(s: GenerationSettings, names?: AudioNames): SettingRow[] {
  const destination = DESTINATIONS.find((d) => d.id === s.destination)?.label ?? s.destination
  const optional: [string, string | null][] = [
    ['Description', s.description || null],
    ['Style', s.style],
    ['Voice', voiceRow(s, names)],
    ['Music', s.music ? (names?.music ?? s.music) : null],
    ['Captions', s.voice && s.captions ? 'On' : null],
  ]
  return [
    { label: 'Kind', value: kindLabel(s.kind), isLocked: true },
    { label: 'Destination', value: destination, isLocked: true },
    ...optional.flatMap(([label, value]) => (value ? [{ label, value, isLocked: false }] : [])),
  ]
}

/** Changes whenever the version list may have changed, so the drawer knows when to reload. */
export const versionsKey = (blocks: readonly MessageBlock[]): string =>
  blocks
    .flatMap((b) =>
      b.type === 'result'
        ? [`${b.id}${b.removed ? 'x' : ''}`]
        : b.type === 'version-note'
          ? [b.id]
          : [],
    )
    .join(',')

/** The version being looked at: the one the user picked, else the newest (versions come newest first). */
export const selectedVersion = (
  versions: readonly Version[],
  pickedId?: string,
): Version | undefined => versions.find((v) => v.id === pickedId) ?? versions[0]

/** The panel header's second line, as the template's "Document · Updated just now". */
export const panelSubtitle = (kind: string, version: Version | undefined): string =>
  version ? `${kind} · Updated ${formatTime(version.createdAt)}` : `${kind} · Nothing made yet`
