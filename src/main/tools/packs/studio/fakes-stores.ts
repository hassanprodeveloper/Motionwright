import { randomUUID } from 'node:crypto'
import { basename, join } from 'node:path'
import type { Element } from '@shared/elements'
import type { Output } from '@shared/outputs'
import type { ElementResolver, OutputStore } from '../../../harness/ports'

/** In-memory output store and element library for pack tests (spec 052). Not used by app code. */

export type FakeOutputs = OutputStore & { added: { outputId: string; files: string[] }[] }

export const AT = new Date(0).toISOString()

export function fakeOutputs(dir: string): FakeOutputs {
  const all = new Map<string, Output>()
  const added: { outputId: string; files: string[] }[] = []
  const version = (n: number, files: string[]) => ({
    id: `v${n}`,
    createdAt: AT,
    files: files.map((f) => `v${n}/${basename(f)}`),
  })
  return {
    added,
    create: async ({ sessionId, kind, title, destination, files }) => {
      const id = randomUUID()
      added.push({ outputId: id, files })
      const o: Output = {
        id,
        sessionId,
        kind,
        title,
        createdAt: AT,
        updatedAt: AT,
        current: 'v1',
        lastVersion: 1,
        versions: [version(1, files)],
        collectionIds: [],
        ...(destination ? { destination } : {}),
      }
      all.set(id, o)
      return o
    },
    addVersion: async (ref, files) => {
      added.push({ outputId: ref.outputId, files })
      const o = all.get(ref.outputId)
      if (!o) throw new Error('no such output')
      const v = version(o.lastVersion + 1, files)
      const next: Output = {
        ...o,
        current: v.id,
        lastVersion: o.lastVersion + 1,
        versions: [...o.versions, v],
      }
      all.set(o.id, next)
      return next
    },
    get: async (_s, id) => all.get(id),
    list: async () => [...all.values()],
    rollback: async (_s, id) => all.get(id) as Output,
    absolutePath: (_s, id, rel) => join(dir, 'outputs', id, rel),
  }
}

export function fakeElements(list: Element[] = []): ElementResolver {
  const find = (id: string) => list.find((e) => e.id === id)
  return {
    get: async (ref) => (find(ref.id)?.kind === ref.kind ? find(ref.id) : undefined),
    resolve: async (ref) => {
      const e = find(ref.id)
      if (!e) throw new Error('That element is no longer in the library.')
      return e.file
    },
    search: async (_q, kinds) => list.filter((e) => !kinds || kinds.includes(e.kind)),
  }
}

export const element = (e: Partial<Element> & Pick<Element, 'id' | 'kind' | 'name'>): Element => ({
  file: `/library/${e.id}.wav`,
  source: 'upload',
  tags: [],
  createdAt: AT,
  ...e,
})
