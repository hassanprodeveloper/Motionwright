import { z } from 'zod'
import { DestinationId, Kind } from './generation'
import { RenderStage } from './render'
import { VersionId } from './version'

/** One row of the Gallery: a generation and its current version (ADR 0010). */
export const GalleryItem = z.object({
  id: z.uuid(),
  title: z.string().min(1),
  kind: Kind,
  destination: DestinationId,
  createdAt: z.string(),
  /** Null while the generation has no video yet. */
  currentVersionId: VersionId.nullable(),
  stage: RenderStage.nullable(),
  versionCount: z.number().int().min(0),
  /** Path relative to the generation folder, served through `app-media://`. Absent until one exists. */
  thumbnail: z.string().optional(),
  /** Names of things that depend on this generation (brand kits, collections). Empty today. */
  dependents: z.array(z.string()),
  /** The collection it belongs to and its name; absent for a one-off (spec 015). */
  collectionId: z.uuid().optional(),
  collectionName: z.string().optional(),
})
export type GalleryItem = z.infer<typeof GalleryItem>

export const RenameInput = z.object({ id: z.uuid(), title: z.string().trim().min(1).max(80) })

/** `<generation id>-<timestamp>`: the folder name under `<data>/trash/`. */
export const TrashId = z
  .string()
  .regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-[0-9A-Za-z-]{1,40}$/i)
