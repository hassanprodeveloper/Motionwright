// Adapted from Orca src/shared/speech/openai-compatible-endpoint.ts (MIT, © 2026 Lovecast Inc.).

/** True when two base URLs reach the same endpoint, so a saved key still applies. */
export function sameEndpoint(a: string, b: string): boolean {
  const clean = (url: string): string => url.trim().replace(/\/+$/, '').toLowerCase()
  return clean(a) === clean(b)
}
