import { splitSentences } from '../align'
import type { Delivery, PauseCue, ScriptLine } from '../schemas'
import { speakableText } from './speakable'

/** Carried over from `main:src/main/audio/delivery.ts` (spec 021). */

/** One piece the speech engine says in a single go. */
export type Unit = { text: string; speed: number; pauseAfter: number; line: number }
export type Plan = { lines: ScriptLine[]; units: Unit[] }
export type PlanInput = { script?: string | undefined; lines?: ScriptLine[] | undefined }

const PACE: Record<Delivery, number> = {
  neutral: 1,
  warm: 0.96,
  upbeat: 1.07,
  calm: 0.92,
  emphatic: 0.93,
  soft: 0.9,
}
/** Seconds of silence after a line. */
const PAUSE: Record<PauseCue, number> = { none: 0.1, short: 0.26, beat: 0.46, long: 0.8 }
const CLAUSE_PAUSE = 0.17
const SPLIT_ABOVE = 70
const MIN_PIECE = 18

const wordCount = (t: string): number => t.split(/\s+/).filter(Boolean).length
const upperFirst = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1)
const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n))

/** "X, and Y." becomes "X. And Y." when it is long: people speak in shorter sentences than they write. */
function conversational(sentence: string): string[] {
  if (wordCount(sentence) < 16) return [sentence]
  const at = sentence.search(/, (?:and|but|so) /)
  if (at < 25 || sentence.length - at < 25) return [sentence]
  const rest = sentence.slice(at + 2)
  return [`${sentence.slice(0, at)}.`, (rest[0] ?? '').toUpperCase() + rest.slice(1)]
}

/** A plain script becomes lines: sentences, a blank line is a beat, ? and ! change the delivery. */
function linesFromScript(script: string): ScriptLine[] {
  const out: ScriptLine[] = []
  for (const paragraph of script.split(/\n\s*\n/)) {
    const sentences = splitSentences(paragraph.replace(/\s+/g, ' ')).flatMap(conversational)
    sentences.forEach((text, i) => {
      const last = text.at(-1)
      const delivery: Delivery | undefined =
        last === '?' ? 'warm' : last === '!' ? 'upbeat' : undefined
      const line: ScriptLine = { text, ...(delivery ? { delivery } : {}) }
      if (i === sentences.length - 1) line.pause = 'long'
      out.push(line)
    })
  }
  const final = out.at(-1)
  if (final) delete final.pause
  return out.map((l, i) =>
    i === out.length - 1 && out.length > 2 && !l.delivery ? { ...l, delivery: 'emphatic' } : l,
  )
}

/** Splits a long line at commas and small joining words so each piece gets its own breath. */
function clauses(text: string): string[] {
  if (text.length <= SPLIT_ABOVE) return [text]
  const parts = text.split(/(?<=,)\s+|\s+(?=(?:and|but|so|which|because|while) )/)
  const pieces: string[] = []
  for (const part of parts) {
    const prev = pieces.at(-1)
    if (prev !== undefined && (prev.length < MIN_PIECE || part.length < MIN_PIECE))
      pieces[pieces.length - 1] = `${prev} ${part}`
    else pieces.push(part)
  }
  return pieces
}

/** Short lines get a breath, long ones and questions a beat to land. */
const defaultCue = (text: string): PauseCue =>
  text.endsWith('?') || wordCount(text) >= 12 ? 'beat' : 'short'

/** Seconds of silence after a line, as `planDelivery` puts it between lines. */
export const pauseSeconds = (line: ScriptLine): number => PAUSE[line.pause ?? defaultCue(line.text)]

/** Decides how every line is paced and where the pauses go. Pure, so it is tested without any audio. */
export function planDelivery(input: PlanInput, baseSpeed = 1): Plan {
  const source = input.lines ?? linesFromScript(input.script ?? '')
  const lines = source
    .map((l) => ({ ...l, text: upperFirst(speakableText(l.text)) }))
    .filter((l) => /\p{L}|\d/u.test(l.text))
  if (lines.length === 0) throw new Error('The script has no words to speak.')
  const units: Unit[] = []
  lines.forEach((line, index) => {
    const words = wordCount(line.text)
    const length = words <= 4 ? 0.94 : words >= 16 ? 1.04 : 1
    const pieces = clauses(line.text)
    pieces.forEach((text, i) => {
      const finalPiece = i === pieces.length - 1
      const pace = PACE[line.delivery ?? 'neutral'] * length * (finalPiece && i > 0 ? 0.97 : 1)
      const cue = line.pause ?? defaultCue(line.text)
      const isLast = index === lines.length - 1 && finalPiece
      units.push({
        text,
        speed: Math.round(clamp(pace * baseSpeed, 0.5, 2) * 1000) / 1000,
        pauseAfter: isLast ? 0 : finalPiece ? PAUSE[cue] : CLAUSE_PAUSE,
        line: index,
      })
    })
  })
  return { lines, units }
}
