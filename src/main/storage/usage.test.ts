import { describe, expect, it } from 'vitest'
import { computeUsage, dirSize } from './usage'
import type { DirEntry, StorageFs } from './fs'

type Node = number | { link: true } | { hard: string; size: number } | Node[] | Tree
type Tree = { [name: string]: Node }

/** An in-memory file system: numbers are files, `{link}` a symlink; listed paths fail as unreadable. */
function fakeFs(tree: Tree, unreadable: string[] = []): StorageFs {
  return {
    list: async (path) => {
      if (unreadable.includes(path)) throw Object.assign(new Error('denied'), { code: 'EACCES' })
      let node: unknown = tree
      for (const part of path.split('/').filter(Boolean)) {
        node = (node as Tree)[part]
        if (node === undefined) throw Object.assign(new Error('gone'), { code: 'ENOENT' })
      }
      return Object.entries(node as Tree).map(([name, v]): DirEntry => {
        if (typeof v === 'number') return { name, kind: 'file', size: v, id: `f:${path}/${name}` }
        if ('link' in v) return { name, kind: 'link', size: 0, id: '' }
        if ('hard' in v) return { name, kind: 'file', size: Number(v.size), id: String(v.hard) }
        return { name, kind: 'dir', size: 0, id: '' }
      })
    },
  }
}
const tree: Tree = {
  data: {
    generations: {
      g1: {
        'generation.json': 10,
        versions: {
          v1: { 'output.mp4': 100, 'thumb.jpg': 5 },
          v2: { 'output.mp4': 200, 'thumb.jpg': 7 },
        },
        '.render': { job: { 'a.mp4': 50 } },
        '.trash': { stamp: { v3: { 'output.mp4': 30 } } },
      },
    },
    libraries: { voices: { 'index.json': 3 } },
    trash: { 'g2-x': { 'generation.json': 4 } },
  },
  tools: { ffmpeg: { '7': { ffmpeg: 1000 } }, 'state.json': 2 },
}

describe('computeUsage', () => {
  it('adds up every category and the per-generation breakdown', async () => {
    const usage = await computeUsage({
      root: '/r',
      fs: fakeFs({ r: tree }),
      titles: { g1: 'Teaser' },
    })
    expect(usage.categories).toEqual({
      outputs: 200,
      history: 100,
      working: 5 + 7 + 50,
      libraries: 3,
      trash: 30 + 4,
      modules: 1000,
      other: 10 + 2,
    })
    expect(usage.modules).toEqual([{ id: 'ffmpeg', bytes: 1000 }])
    expect(usage.generations).toEqual([
      {
        id: 'g1',
        title: 'Teaser',
        outputs: 200,
        history: 100,
        versions: [
          { id: 'v1', bytes: 100 },
          { id: 'v2', bytes: 200 },
        ],
      },
    ])
    expect(usage.unreadable).toBe(0)
  })

  it('counts a missing folder as zero', async () => {
    const usage = await computeUsage({ root: '/r', fs: fakeFs({ r: {} }), titles: {} })
    expect(Object.values(usage.categories).every((n) => n === 0)).toBe(true)
    expect(usage.unreadable).toBe(0)
  })

  it('skips an unreadable folder and counts it', async () => {
    const fs = fakeFs({ r: tree }, ['/r/data/libraries/voices'])
    const usage = await computeUsage({ root: '/r', fs, titles: {} })
    expect(usage.categories.libraries).toBe(0)
    expect(usage.unreadable).toBe(1)
  })

  it('does not follow symlinks and counts a hard-linked file once', async () => {
    const t: Tree = {
      data: {
        libraries: {
          loop: { link: true },
          a: { hard: 'same', size: 40 },
          b: { hard: 'same', size: 40 },
        },
      },
    }
    const usage = await computeUsage({ root: '/r', fs: fakeFs({ r: t }), titles: {} })
    expect(usage.categories.libraries).toBe(40)
  })

  it('sums one folder with dirSize', async () => {
    const fs = fakeFs({ r: tree })
    expect(await dirSize(fs, '/r/data/generations/g1/versions')).toEqual({
      bytes: 312,
      unreadable: 0,
    })
    expect(await dirSize(fs, '/r/nothing')).toEqual({ bytes: 0, unreadable: 0 })
  })
})
