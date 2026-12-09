import type { StorageUsage } from '@shared/storage'

/** One row of the Storage tree: a generation, or one of its versions. */
export type TreeRow = {
  id: string
  name: string
  kind: 'generation' | 'version'
  /** Bytes of the current version (a generation) or of this version when it is the current one. */
  current: number
  /** Bytes of older versions (a generation) or of this version when it is not the current one. */
  history: number
  total: number
  isCurrent: boolean
  children?: TreeRow[]
}

const number = (versionId: string): number => Number(versionId.replace(/\D/g, '')) || 0

/** Generations with their versions underneath, newest version first (the highest number is the current one). */
export function treeRows(generations: StorageUsage['generations']): TreeRow[] {
  return generations.map((g) => {
    const versions = [...(g.versions ?? [])].sort((a, b) => number(b.id) - number(a.id))
    const children = versions.map<TreeRow>((v, i) => ({
      id: `${g.id}/${v.id}`,
      name: v.id,
      kind: 'version',
      current: i === 0 ? v.bytes : 0,
      history: i === 0 ? 0 : v.bytes,
      total: v.bytes,
      isCurrent: i === 0,
    }))
    return {
      id: g.id,
      name: g.title,
      kind: 'generation',
      current: g.outputs,
      history: g.history,
      total: g.outputs + g.history,
      isCurrent: false,
      ...(children.length > 0 ? { children } : {}),
    }
  })
}

export type SortKey = 'name' | 'current' | 'history' | 'total'

/** Ascending comparator for one column; the table flips it for descending. */
export const compareRows =
  (key: SortKey) =>
  (a: TreeRow, b: TreeRow): number =>
    key === 'name'
      ? a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
      : a[key] - b[key]

/** How many videos are selected and the space they use. */
export function bulkSummary(
  rows: readonly TreeRow[],
  selected: ReadonlySet<string>,
): { count: number; bytes: number } {
  const chosen = rows.filter((r) => selected.has(r.id))
  return { count: chosen.length, bytes: chosen.reduce((n, r) => n + r.total, 0) }
}
