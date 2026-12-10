/** The one remote file a composition may load (HyperFrames needs GSAP). */
export const GSAP_URL = 'https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js'

const NETWORK_API = /\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon)\b|\bimport\s*\(/
const REMOTE_URL = /(?:https?:|wss?:)?\/\/[^\s"'<>)`\\]+/gi
const XML_NAMESPACE = /^https?:\/\/www\.w3\.org\//i

/**
 * Why a composition file must not be rendered, or undefined when it is fine. Rejects network APIs and
 * every remote URL except the pinned GSAP script (a data-exfiltration path under prompt injection).
 */
export function remoteRefProblem(path: string, content: string): string | undefined {
  const api = NETWORK_API.exec(content)
  if (api) return `${path} uses ${api[0].trim()}; compositions must not touch the network.`
  for (const m of content.matchAll(REMOTE_URL)) {
    const url = m[0]
    if (url === GSAP_URL || XML_NAMESPACE.test(url)) continue
    return `${path} points at a remote address (${url.slice(0, 60)}); use files placed in assets/ instead.`
  }
  return undefined
}
