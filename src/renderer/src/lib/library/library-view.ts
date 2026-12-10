import type { ElementKind } from '@shared/elements'
import type { ElementView, ImportBatch } from '@shared/assets/library'
import { pending } from '@shared/assets/pending'

export const KIND_TABS: readonly ElementKind[] = [
  'image',
  'logo',
  'font',
  'voice',
  'music',
  'video',
]

/** One tab per kind, always all six, each with its count and label ("Images 3"). */
export const libraryTabs = (
  elements: readonly ElementView[],
): { kind: ElementKind; label: string; count: number }[] => pending('libraryTabs', elements)

/** The `accept` attribute of the drop zone and file input for a kind, from IMPORT_RULES (".png,.jpg,…"). */
export const acceptFor = (kind: ElementKind): string => pending('acceptFor', kind)

/**
 * The toast after an import: "Added 2 images", "Added 1 font. 1 file was not added: <reason>" or
 * "Nothing was added: <reason>"; undefined when the batch is empty (the user cancelled).
 */
export const importMessage = (kind: ElementKind, batch: ImportBatch): string | undefined =>
  pending('importMessage', kind, batch)

/**
 * The delete confirmation: moves to the trash for 14 days; when `usage` > 0 it says how many messages
 * mention it and that those chats keep working (they hold copies).
 */
export const deleteElementPrompt = (
  element: ElementView,
  usage: number,
): { title: string; body: string } => pending('deleteElementPrompt', element, usage)

/** "1.2 MB · 0:42" style facts under a card: size, and length for audio and video. */
export const elementFacts = (element: ElementView): string => pending('elementFacts', element)

/** How to mention it, shown on the card: "@Logo dark". */
export const mentionHint = (element: Pick<ElementView, 'name'>): string =>
  pending('mentionHint', element)

/**
 * The Voices tab (review round 1: Voices UI belongs to the Library): "Your recordings" (source upload or
 * output, renamable and deletable) and "Voice pack" (source pack, read-only, play only). `showPackInstall`
 * when the pack is not installed: the ported voice-pack card offers the download (spec 038).
 */
export const voiceSections = (
  elements: readonly ElementView[],
  packInstalled: boolean,
): { recordings: ElementView[]; pack: ElementView[]; showPackInstall: boolean } =>
  pending('voiceSections', elements, packInstalled)

/** What the card menu offers: pack elements only play and copy `@Name`; others also rename, tag and delete. */
export const elementActions = (
  element: Pick<ElementView, 'source'>,
): ('play' | 'mention' | 'rename' | 'tags' | 'delete')[] => pending('elementActions', element)
