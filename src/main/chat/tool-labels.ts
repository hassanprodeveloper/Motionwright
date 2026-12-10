const LABELS: Record<string, string> = {
  search_web: 'Searching the web',
  fetch_page: 'Reading a page',
  read_site_brand: 'Reading a site’s brand',
  apply_brand: 'Applying the brand',
  ask_brand_basics: 'Preparing the brand form',
  show_form: 'Preparing a form',
  show_choices: 'Preparing choices',
  ask_questions: 'Preparing questions',
  show_plan: 'Writing the plan',
  update_settings: 'Updating settings',
  write_files: 'Writing the composition',
  render: 'Rendering a draft',
  make_voiceover: 'Making the voiceover',
  make_music: 'Making the music',
  note_design: 'Noting a design decision',
  check_platform_metadata: 'Checking platform limits',
  record_decision: 'Recording a decision',
  record_feedback: 'Recording feedback',
  open_panel: 'Opening a panel',
  analyze_logo: 'Reading the logo',
  propose_kit: 'Updating the kit draft',
  audit_logo: 'Checking the logo',
  propose_logo: 'Designing logo concepts',
  suggest_palette: 'Choosing colour palettes',
  tint_scale: 'Building a shade scale',
}

const bare = (name: string): string => name.replace(/^mcp__.*?__/, '')

/** A plain label for an app tool; an unknown tool gets its name with spaces. */
export const toolLabel = (name: string): string => {
  const n = bare(name)
  const known = LABELS[n]
  if (known) return known
  const spaced = n.replace(/_/g, ' ')
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

const first = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined)

/** One short line about a tool input: a query, an address or a file count; never content (spec 024). */
export function toolDetail(input: unknown): string | undefined {
  if (typeof input !== 'object' || input === null) return undefined
  const o = input as Record<string, unknown>
  const line = first(o['query']) ?? first(o['url'])
  if (line) return line.slice(0, 160)
  if (Array.isArray(o['files']))
    return `${o['files'].length} file${o['files'].length === 1 ? '' : 's'}`
  return undefined
}

/** A label that names what the tool works on, for example `Searching the web for “kine app”`; undefined when unknown. */
export function humanLabel(name: string, input: unknown): string | undefined {
  const detail = toolDetail(input)
  if (!detail) return undefined
  const n = bare(name)
  if (n === 'search_web') return `Searching the web for “${detail}”`
  if (n === 'fetch_page' || n === 'read_site_brand') {
    try {
      return `${toolLabel(n)}: ${new URL(detail).hostname}`
    } catch {
      return undefined
    }
  }
  return undefined
}
