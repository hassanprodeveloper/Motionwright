/** Carried over from `main:src/main/audio/speakable.ts` (spec 021). */

/** Contractions people use when they talk. Each needs a following word so a sentence-final "is" stays as written. */
const CONTRACTIONS: [RegExp, string][] = [
  [/\bcan ?not\b/gi, "can't"],
  [/\bwill not\b/gi, "won't"],
  [/\b(do|does|did|is|are|was|were|has|have|had|would|should|could) not\b/gi, "$1n't"],
  [/\b(it|that|there|what|here|who) is(?= \w)/gi, "$1's"],
  [/\b(we|you|they) are(?= \w)/gi, "$1're"],
  [/\bI am(?= \w)/g, "I'm"],
  [/\b(we|you|they|I) have(?= (?:been|got|a|all|just|already|never)\b)/gi, "$1've"],
  [/\b(we|you|they|it|I|that) will(?= \w)/gi, "$1'll"],
  [/\blet us\b/gi, "let's"],
]

const SYMBOLS: [RegExp, string][] = [
  [/(\d)\s?%/g, '$1 percent'],
  [/\s&\s/g, ' and '],
  [/\be\.g\.,?/gi, 'for example'],
  [/\bi\.e\.,?/gi, 'that is'],
  [/\s[—–-]{1,2}\s|\s?[—–]\s?/g, ', '],
  [/[;:](?=\s)/g, ','],
]

const MARKUP = /[*_`#>[\]]|\p{Extended_Pictographic}|️/gu

/** Keeps the capital of the original first letter, so "It is" becomes "It's". */
const keepCase = (from: string, to: string): string =>
  from[0] && from[0] === from[0].toUpperCase() && to[0] ? to[0].toUpperCase() + to.slice(1) : to

/** Rewrites text so a speech engine says it the way a person would: contractions, spelled symbols, no markup. */
export function speakableText(text: string): string {
  let out = text.replace(MARKUP, '')
  for (const [pattern, to] of SYMBOLS) out = out.replace(pattern, to)
  for (const [pattern, to] of CONTRACTIONS)
    out = out.replace(pattern, (match, ...groups: unknown[]) => {
      const first = groups[0]
      const spoken = typeof first === 'string' ? to.replace('$1', first) : to
      return keepCase(match, spoken)
    })
  return out
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.!?])/g, '$1')
    .trim()
}
