import { z } from 'zod'
import { Output, OutputKind, OutputRef, VersionId } from '../outputs'

/** One Gallery card: an output across all sessions, with its current version (ADR 0023, spec 053). */
export const GalleryItem = z.object({
  sessionId: z.uuid(),
  outputId: z.uuid(),
  kind: OutputKind,
  title: z.string().min(1),
  /** The session that made it; "Untitled chat" when the session is gone. */
  sessionTitle: z.string(),
  destination: z.string().optional(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  current: VersionId,
  versionCount: z.number().int().min(1),
  /** `app-media://output/...` address of a preview image; absent when none exists yet. */
  thumbnailUrl: z.string().optional(),
  collectionIds: z.array(z.uuid()),
})
export type GalleryItem = z.infer<typeof GalleryItem>

/** What the Gallery toolbar filters on. All fields optional; empty means "everything". */
export const GalleryFilter = z.object({
  kind: OutputKind.optional(),
  collectionId: z.uuid().optional(),
  sessionId: z.uuid().optional(),
  /** Matches the output title and the session title, case-insensitive. */
  search: z.string().trim().max(80).optional(),
})
export type GalleryFilter = z.infer<typeof GalleryFilter>

/** One version row of the detail view, with playable or viewable addresses. */
export const VersionView = z.object({
  id: VersionId,
  createdAt: z.iso.datetime(),
  note: z.string().optional(),
  isCurrent: z.boolean(),
  /** `app-media://` address of every file, main file first. */
  urls: z.array(z.string()).min(1),
  bytes: z.number().int().min(0),
})
export type VersionView = z.infer<typeof VersionView>

export const OutputDetail = z.object({ output: Output, versions: z.array(VersionView).min(1) })
export type OutputDetail = z.infer<typeof OutputDetail>

export const OUTPUT_TITLE_MAX = 80
export const RenameOutputInput = OutputRef.extend({
  title: z.string().trim().min(1).max(OUTPUT_TITLE_MAX),
})

/** Pushed on `outputs:changed` so the Gallery refreshes without polling. */
export const OutputsChanged = z.object({ sessionId: z.uuid().optional() })
export type OutputsChanged = z.infer<typeof OutputsChanged>
