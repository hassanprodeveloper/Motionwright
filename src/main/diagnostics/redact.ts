export type RedactOptions = {
  /** The user's home folder; replaced by `~`. */
  home: string
  /** Free text the user typed that must never leave, such as generation titles. */
  privateStrings: string[]
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const TOKENS: RegExp[] = [
  /\bsk-[A-Za-z0-9_-]{16,}/g,
  /\bgh[pousr]_[A-Za-z0-9]{20,}/g,
  /\bxox[baprs]-[A-Za-z0-9-]{10,}/g,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{10,}/gi,
  /\b[A-Za-z0-9+/_-]{40,}={0,2}/g,
]

/**
 * Removes what must not leave the computer from a line of diagnostics text: the home folder
 * (and any /Users/<name> or C:\Users\<name> path), tokens and key=value secrets, and the strings
 * the user typed. Code does this, never a prompt (spec 018).
 */
export function redact(text: string, { home, privateStrings }: RedactOptions): string {
  let out = text
  for (const s of privateStrings) {
    if (s.trim().length >= 3) out = out.replace(new RegExp(escape(s), 'g'), '[private]')
  }
  if (home.length > 1) {
    for (const variant of new Set([home, home.replace(/\\/g, '/'), encodeURI(home)])) {
      out = out.replace(new RegExp(escape(variant), 'gi'), '~')
    }
  }
  out = out
    .replace(/\/(?:Users|home)\/[^/\s'"]+/g, '~')
    .replace(/[A-Za-z]:\\Users\\[^\\\s'"]+/g, '~')
  for (const re of TOKENS) out = out.replace(re, '[redacted]')
  return out.replace(
    /\b(api[_-]?key|token|secret|password|authorization)(["']?\s*[=:]\s*)(?!\[redacted\])\S+/gi,
    '$1$2[redacted]',
  )
}
