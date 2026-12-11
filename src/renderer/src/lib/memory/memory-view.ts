import type { Memory, MemoryKind, MemoryMode } from '@shared/memory'

export const KIND_ORDER: readonly MemoryKind[] = ['about-you', 'preference', 'correction', 'fact']

export const KIND_LABELS: Record<MemoryKind, string> = {
  'about-you': 'About you',
  preference: 'Preferences',
  correction: 'Corrections',
  fact: 'Facts',
}

export type MemoryGroup = { kind: MemoryKind; label: string; items: Memory[] }

/** Memories whose title or body contains the search text (ignoring case); blank search keeps all. */
export const searchMemories = (memories: readonly Memory[], query: string): Memory[] => {
  const q = query.trim().toLowerCase()
  return q
    ? memories.filter((m) => `${m.title}\n${m.body}`.toLowerCase().includes(q))
    : [...memories]
}

/** Groups by kind in a fixed order, skipping empty kinds; each group keeps the input order. */
export const groupByKind = (memories: readonly Memory[]): MemoryGroup[] =>
  KIND_ORDER.map((kind) => ({
    kind,
    label: KIND_LABELS[kind],
    items: memories.filter((m) => m.kind === kind),
  })).filter((g) => g.items.length > 0)

/** The first non-empty line of the body, for a list row. */
export const preview = (body: string, max = 140): string => {
  const line = (body.split('\n').find((l) => l.trim() !== '') ?? '').trim()
  return line.length > max ? `${line.slice(0, max - 1)}…` : line
}

/** The three memory settings (spec 055 AC-11), in the order shown. */
export const MEMORY_MODE_OPTIONS: readonly {
  value: MemoryMode
  label: string
  description: string
}[] = [
  {
    value: 'on',
    label: 'On',
    description: 'The agent uses memory and saves new things you tell it.',
  },
  {
    value: 'read-only',
    label: 'Read only',
    description: 'The agent uses memory but cannot save or forget.',
  },
  { value: 'off', label: 'Off', description: 'The agent sees no memory and cannot save any.' },
]
