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

const build = (host: string, segments: string[]): string =>
  `app-media://${host}/${segments.map(encodeURIComponent).join('/')}`

/** `relative` is the path inside the output folder, for example `v2/thumb.png`. */
export const outputMediaUrl = (sessionId: string, outputId: string, relative: string): string =>
  build(MEDIA_HOSTS.output, [sessionId, outputId, ...relative.split('/')])

/** `file` is one plain file name inside the element folder. */
export const elementMediaUrl = (elementId: string, file: string): string =>
  build(MEDIA_HOSTS.element, [elementId, file])

/** `relative` is `AttachmentRef.file` or `.thumb` (`attachments/<name>`); the URL carries only `<name>`. */
export const attachmentMediaUrl = (sessionId: string, relative: string): string =>
  build(MEDIA_HOSTS.attachment, [sessionId, relative.split('/').at(-1) ?? relative])
