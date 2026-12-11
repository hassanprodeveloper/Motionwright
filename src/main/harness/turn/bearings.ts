import type { Job } from '@shared/jobs'
import type { SessionState } from '@shared/sessions'
import { escapeTags } from '../../security/escape-tags'

/** Largest bearings text in characters (about 1.5k tokens). */
export const BEARINGS_MAX = 6000

export type BearingsInput = {
  state: SessionState
  /** Brand kit summary (W5); undefined = no kit attached or the kit is gone. */
  brandKit?: string
  /** Jobs in `state.waitingOn`, as far as the queue still knows them. */
  waitingJobs?: Pick<Job, 'id' | 'label' | 'status'>[]
  /** Memory index lines from `memoryIndexText` (already escaped and capped); undefined = no section. */
  memory?: string
}

const SHORTENED = '…(shortened)'

type Parts = { brief: string; notes: readonly string[] }

/** Brief, brand kit, plan and notes can hold text copied from the web: no tag may survive (security M3). */
const render = ({ state, brandKit, waitingJobs = [] }: BearingsInput, p: Parts): string => {
  const out = [
    `Brief: ${escapeTags(p.brief) || '(none)'}`,
    `Brand kit: ${brandKit === undefined ? 'none' : escapeTags(brandKit)}`,
  ]
  if (state.plan.length > 0)
    out.push(
      [
        'Plan:',
        ...state.plan.map((s) => `- [${s.done ? 'x' : ' '}] ${escapeTags(s.title)}`),
      ].join('\n'),
    )
  if (p.notes.length > 0)
    out.push(['Notes:', ...p.notes.map((n) => `- ${escapeTags(n)}`)].join('\n'))
  const tools = state.loadedTools.length > 0 ? state.loadedTools.join(', ') : 'core only'
  out.push(`Loaded tools: ${tools}`)
  if (waitingJobs.length > 0)
    out.push(
      [
        'Waiting on jobs:',
        ...waitingJobs.map((j) => `- ${escapeTags(j.label)} (${j.status}, ${j.id})`),
      ].join('\n'),
    )
  return out.join('\n\n')
}

/**
 * The bearings sent with every turn (spec 047 AC-14..AC-16, ADR 0023), built only from `session.json` and
 * the brand kit, never from chat. Sections in this order, each with its heading line:
 * `Brief:` (or "(none)"), `Brand kit:` (summary or "none"), `Plan:` (`- [x]`/`- [ ]` per step, omitted when
 * empty), `Notes:` (one `- ` line each, omitted when empty), `Loaded tools:` (comma list or "core only"),
 * `Waiting on jobs:` (`- <label> (<status>, <id>)`, omitted when empty).
 * Never longer than BEARINGS_MAX: drops the oldest notes first, then cuts the brief and marks the cut with
 * "…(shortened)".
 */
const buildCore = (input: BearingsInput): string => {
  let notes = input.state.notes
  const brief = input.state.brief
  let text = render(input, { brief, notes })
  while (text.length > BEARINGS_MAX && notes.length > 0) {
    notes = notes.slice(1)
    text = render(input, { brief, notes })
  }
  if (text.length <= BEARINGS_MAX) return text
  const over = text.length - BEARINGS_MAX
  const keep = Math.max(0, brief.length - over - SHORTENED.length)
  text = render(input, { brief: `${brief.slice(0, keep)}${SHORTENED}`, notes })
  // Last resort (a huge brand kit or plan): cut the whole text.
  return text.length <= BEARINGS_MAX
    ? text
    : `${text.slice(0, BEARINGS_MAX - SHORTENED.length)}${SHORTENED}`
}

/** The core bearings (capped at BEARINGS_MAX) plus the `<memory>` section, which has its own cap (spec 055). */
export const buildBearings = (input: BearingsInput): string => {
  const core = buildCore(input)
  return input.memory ? `${core}\n\n<memory>\n${input.memory}\n</memory>` : core
}
