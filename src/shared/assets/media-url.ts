import { pending } from './pending'

/**
 * `app-media://` addresses for W7 files (ADR 0016 as amended by ADR 0024). Each path segment is
 * URI-encoded; the main-process resolvers in `src/main/media/serve-harness.ts` decode and jail them.
 *
 * - `app-media://output/<sessionId>/<outputId>/<vN>/<file>` an output version's file
 * - `app-media://element/<elementId>/<file>` a library element's file
 * - `app-media://attachment/<sessionId>/<file>` an image sent in a chat (or its thumbnail)
 */
export const MEDIA_HOSTS = {
  output: 'output',
  element: 'element',
  attachment: 'attachment',
} as const

/** `relative` is the path inside the output folder, for example `v2/thumb.png`. */
export const outputMediaUrl = (sessionId: string, outputId: string, relative: string): string =>
  pending('outputMediaUrl', sessionId, outputId, relative)

/** `file` is one plain file name inside the element folder. */
export const elementMediaUrl = (elementId: string, file: string): string =>
  pending('elementMediaUrl', elementId, file)

/** `relative` is `AttachmentRef.file` or `.thumb` (`attachments/<name>`); the URL carries only `<name>`. */
export const attachmentMediaUrl = (sessionId: string, relative: string): string =>
  pending('attachmentMediaUrl', sessionId, relative)
