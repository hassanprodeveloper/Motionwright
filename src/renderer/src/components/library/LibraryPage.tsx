import type { ReactElement } from 'react'
import type { ElementKind } from '@shared/elements'
import type { ElementView } from '@shared/assets/library'
import { pending } from '@shared/assets/pending'

export type LibraryPageProps = {
  elements: readonly ElementView[]
  kind: ElementKind
  onKind: (kind: ElementKind) => void
  /** Opens the native dialog in main (`elements:import`). */
  onImport: (kind: ElementKind) => void
  /** Dropped files, as bytes (`elements:add`). */
  onDrop: (kind: ElementKind, files: { name: string; data: Uint8Array }[]) => void
  onRename: (id: string, name: string) => void
  onTags: (id: string, tags: string[]) => void
  /** Asks `elements:usage` first, then confirms with `deleteElementPrompt`. */
  onDelete: (id: string) => void
  /** Voice pack state for the Voices tab (from the kept voices module). */
  voicePack: { installed: boolean; onInstall: () => void }
}

/**
 * The element library (PRD R7): `TabList` of `libraryTabs`, an import `Button` and drop zone, a `Grid` of
 * cards (image/logo `Thumbnail`, font sample text in that font, audio play button, video poster) with the
 * name, `mentionHint`, `elementFacts` and tags (`Token`s); rename, tags and delete in a `MoreMenu`.
 * `EmptyState` per kind: "No logos yet. Import one, then type @ in a chat to use it." The Voices tab uses
 * `voiceSections`: recordings, then the read-only voice pack. The kept `VoiceCard`/`VoiceGrid`/`VoicePackCard`
 * are imported where Phase 0 keeps them (not moved); only new wrappers live in `components/library/voices/`.
 */
export function LibraryPage(props: LibraryPageProps): ReactElement {
  return pending('LibraryPage', props)
}
