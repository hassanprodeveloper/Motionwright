import type { ElementKind } from '@shared/elements'
import type { ElementView, ImportBatch } from '@shared/assets/library'
import { IMPORT_RULES } from '@shared/assets/library'
import { TRASH_DAYS } from '@shared/assets/storage'

export const KIND_TABS: readonly ElementKind[] = [
  'image',
  'logo',
  'font',
  'voice',
  'music',
  'video',
]

const TAB_LABEL: Record<ElementKind, string> = {
  image: 'Images',
  logo: 'Logos',
  font: 'Fonts',
  voice: 'Voices',
  music: 'Music',
  video: 'Videos',
}

const NOUN: Record<ElementKind, [one: string, many: string]> = {
  image: ['image', 'images'],
  logo: ['logo', 'logos'],
  font: ['font', 'fonts'],
  voice: ['voice', 'voices'],
  music: ['music track', 'music tracks'],
  video: ['video', 'videos'],
}

/** "1 logo", "3 logos". */
export const countOf = (kind: ElementKind, n: number): string =>
  `${String(n)} ${NOUN[kind][n === 1 ? 0 : 1]}`

/** One tab per kind, always all six, each with its count and label ("Images 3"). */
export const libraryTabs = (
  elements: readonly ElementView[],
): { kind: ElementKind; label: string; count: number }[] =>
  KIND_TABS.map((kind) => ({
    kind,
    label: TAB_LABEL[kind],
    count: elements.filter((e) => e.kind === kind).length,
  }))

/** The `accept` attribute of the drop zone and file input for a kind, from IMPORT_RULES (".png,.jpg,…"). */
export const acceptFor = (kind: ElementKind): string =>
  IMPORT_RULES[kind].extensions.map((e) => `.${e}`).join(',')

/**
 * The toast after an import: "Added 2 images", "Added 1 font. 1 file was not added: <reason>" or
 * "Nothing was added: <reason>"; undefined when the batch is empty (the user cancelled).
 */
export const importMessage = (kind: ElementKind, batch: ImportBatch): string | undefined => {
  const { added, rejected } = batch
  if (added.length === 0 && rejected.length === 0) return undefined
  const reasons = rejected.map((r) => r.reason).join(' ')
  if (added.length === 0) return `Nothing was added: ${reasons}`
  const head = `Added ${countOf(kind, added.length)}`
  if (rejected.length === 0) return head
  const files = rejected.length === 1 ? '1 file was' : `${String(rejected.length)} files were`
  return `${head}. ${files} not added: ${reasons}`
}

/**
 * The delete confirmation: moves to the trash for 14 days; when `usage` > 0 it says how many messages
 * mention it and that those chats keep working (they hold copies).
 */
export const deleteElementPrompt = (
  element: ElementView,
  usage: number,
): { title: string; body: string } => {
  const trash = `It moves to the trash for ${String(TRASH_DAYS)} days; you can restore it from Storage.`
  const used =
    usage > 0
      ? ` ${usage === 1 ? '1 message mentions' : `${String(usage)} messages mention`} it; those chats keep working.`
      : ''
  return { title: `Delete "${element.name}"?`, body: trash + used }
}

const size = (bytes: number): string => {
  if (bytes < 1024) return `${String(bytes)} B`
  if (bytes < 1024 ** 2) return `${String(Math.round(bytes / 1024))} KB`
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`
  return `${(bytes / 1024 ** 3).toFixed(1)} GB`
}

const clock = (seconds: number): string => {
  const s = Math.round(seconds)
  return `${String(Math.floor(s / 60))}:${String(s % 60).padStart(2, '0')}`
}

/** "1.2 MB · 0:42" style facts under a card: size, and length for audio and video. */
export const elementFacts = (element: ElementView): string =>
  element.seconds === undefined
    ? size(element.bytes)
    : `${size(element.bytes)} · ${clock(element.seconds)}`

/** How to mention it, shown on the card: "@Logo dark". */
export const mentionHint = (element: Pick<ElementView, 'name'>): string => `@${element.name}`

/**
 * The Voices tab (review round 1: Voices UI belongs to the Library): "Your recordings" (source upload or
 * output, renamable and deletable) and "Voice pack" (source pack, read-only, play only). `showPackInstall`
 * when the pack is not installed: the ported voice-pack card offers the download (spec 038).
 */
export const voiceSections = (
  elements: readonly ElementView[],
  packInstalled: boolean,
): { recordings: ElementView[]; pack: ElementView[]; showPackInstall: boolean } => {
  const voices = elements.filter((e) => e.kind === 'voice')
  return {
    recordings: voices.filter((e) => e.source !== 'pack'),
    pack: voices.filter((e) => e.source === 'pack'),
    showPackInstall: !packInstalled,
  }
}

/** What the card menu offers: pack elements only play and copy `@Name`; others also rename, tag and delete. */
export const elementActions = (
  element: Pick<ElementView, 'source'>,
): ('play' | 'mention' | 'rename' | 'tags' | 'delete')[] =>
  element.source === 'pack' ? ['play', 'mention'] : ['play', 'mention', 'rename', 'tags', 'delete']
