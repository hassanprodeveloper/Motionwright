/** Spec 055 AC-7: text that looks like a secret is never saved to memory (best-effort detection). */

const TOKEN_PATTERNS: readonly RegExp[] = [
  /\bsk-[A-Za-z0-9_-]{16,}/, // OpenAI / Anthropic style keys
  /\b(?:ghp|gho|ghu|ghs|ghr|github_pat)_[A-Za-z0-9_]{20,}/, // GitHub
  /\bAKIA[0-9A-Z]{16}\b/, // AWS access key id
  /\bAIza[0-9A-Za-z_-]{30,}/, // Google API key
  /\bxox[abprs]-[A-Za-z0-9-]{10,}/, // Slack
  /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/, // JWT
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{20,}/,
  /\b(?:password|passwd|passcode|pass|pwd|api[_ -]?key|secret|token)\s*(?:is|=|:)\s*\S{6,}/i,
]

const luhn = (digits: string): boolean => {
  let sum = 0
  let double = false
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i])
    if (double) {
      d *= 2
      if (d > 9) d -= 9
    }
    sum += d
    double = !double
  }
  return sum % 10 === 0
}

const hasCardNumber = (text: string): boolean =>
  (text.match(/\b\d(?:[ -]?\d){12,18}\b/g) ?? []).some((run) => luhn(run.replace(/\D/g, '')))

/**
 * The text as written, with spaces collapsed, and with spaces around `-`, `_` and `.` closed up, and with whitespace, `-`, `_` and `.` removed, so a key
 * split by spaces or dashes (`sk- abc...`) still matches. Best-effort only: it cannot catch every
 * disguise, and it may refuse harmless text that merely looks like a secret.
 */
const variants = (text: string): string[] => [
  text,
  text.replace(/\s+/g, ' '),
  text.replace(/\s*([-_.])\s*/g, '$1'),
  text.replace(/[\s\-_.]+/g, ''),
]

/** A plain reason when the text looks like a secret, otherwise undefined. */
export const secretReason = (text: string): string | undefined => {
  if (variants(text).some((v) => TOKEN_PATTERNS.some((p) => p.test(v))))
    return 'This looks like a password, key or token. Memory never stores secrets, so nothing was saved.'
  if (hasCardNumber(text))
    return 'This looks like a card number. Memory never stores payment details, so nothing was saved.'
  return undefined
}
