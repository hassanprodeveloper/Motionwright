/** The part of a Chromium permission request the app's own page may be granted. */
export type MediaRequest = {
  permission: string
  requestingUrl: string
  /** Present on a `media` request: 'audio', 'video'. */
  mediaTypes?: readonly string[]
}

/**
 * Only the app's own page may use the microphone, and only the microphone: no camera, no other site
 * (spec 057). Everything else is refused, as before this handler existed.
 */
export function mayUseMicrophone(
  request: MediaRequest,
  isAppUrl: (url: string) => boolean,
): boolean {
  if (request.permission !== 'media') return false
  if (!isAppUrl(request.requestingUrl)) return false
  const types = request.mediaTypes ?? ['audio']
  return types.length > 0 && types.every((type) => type === 'audio')
}
