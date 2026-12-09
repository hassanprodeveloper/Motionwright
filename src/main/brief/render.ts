import { stringify } from 'yaml'
import type { DesignBrief } from '@shared/design-brief'

/** Section headings, in the DESIGN.md order, then the two Motionwright sections (spec 014). */
export const H = {
  overview: 'Overview',
  colors: 'Colors',
  typography: 'Typography',
  layout: 'Layout',
  motion: 'Motion',
  tone: 'Voice & Content Strategy',
  dos: "Do's and Don'ts",
  audio: 'Audio',
  source: 'Source',
  other: 'Other notes',
} as const

const section = (title: string, lines: readonly string[]): string[] =>
  lines.length ? [`## ${title}`, '', ...lines, ''] : []

const typeLine = (role: string, t: DesignBrief['typography'][string]): string =>
  `- **${role}:** ${[t.family, t.size, t.weight].filter((x) => x !== undefined).join(' ')}`

function frontMatter(b: DesignBrief): string {
  const typography = Object.fromEntries(
    Object.entries(b.typography).map(([role, t]) => [
      role,
      {
        fontFamily: t.family,
        ...(t.size ? { fontSize: t.size } : {}),
        ...(t.weight ? { fontWeight: t.weight } : {}),
      },
    ]),
  )
  const data = {
    version: 'alpha',
    motionwright: b.version,
    name: b.name,
    ...(Object.keys(b.colors).length ? { colors: b.colors } : {}),
    ...(Object.keys(typography).length ? { typography } : {}),
    ...(Object.keys(b.motion).length ? { motion: b.motion } : {}),
  }
  return `---\n${stringify(data, { lineWidth: 0 })}---\n`
}

/** The brief as one Markdown file in the DESIGN.md layout. The same brief always gives the same text. */
export function renderBrief(b: DesignBrief): string {
  const v = b.audio.voice
  const s = b.source
  const parts = [
    ...section(H.overview, b.notes.overview ? [b.notes.overview] : []),
    ...section(
      H.colors,
      Object.entries(b.colors).map(([k, hex]) => `- **${k}:** ${hex}`),
    ),
    ...section(
      H.typography,
      Object.entries(b.typography).map(([k, t]) => typeLine(k, t)),
    ),
    ...section(H.layout, b.layout ? [b.layout] : []),
    ...section(H.motion, [
      ...(b.motion.pace ? [`- Pace: ${b.motion.pace}`] : []),
      ...(b.motion.durationMs !== undefined ? [`- Duration: ${b.motion.durationMs}ms`] : []),
      ...(b.motion.easing ? [`- Easing: ${b.motion.easing}`] : []),
    ]),
    ...section(H.tone, b.notes.tone ? [b.notes.tone] : []),
    ...section(H.dos, [
      ...b.notes.dos.map((d) => `- Do: ${d}`),
      ...b.notes.donts.map((d) => `- Don't: ${d}`),
    ]),
    ...section(H.audio, [
      ...(v ? [`- Voice: ${v.id} (speed ${v.speed})`] : []),
      ...(b.audio.music ? [`- Music: ${b.audio.music}`] : []),
      `- Captions: ${b.audio.captions ? 'on' : 'off'}`,
    ]),
    ...section(H.source, [
      ...(s.kind ? [`- Kind: ${s.kind}`] : []),
      ...(s.destination ? [`- Destination: ${s.destination}`] : []),
      ...(b.style ? [`- Style: ${b.style}`] : []),
      ...(s.brandKit ? [`- Brand kit: ${s.brandKit}`] : []),
      ...(s.appVersion ? [`- App version: ${s.appVersion}`] : []),
      ...(s.created ? [`- Created: ${s.created}`] : []),
    ]),
    ...section(H.other, b.notes.other ? [b.notes.other] : []),
  ]
  return `${frontMatter(b)}\n${parts.join('\n')}`.trimEnd() + '\n'
}
