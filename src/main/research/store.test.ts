import { mkdtemp, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createResearchStore, normaliseQuery, urlsIn } from './store'

const make = async () => {
  const root = await mkdtemp(join(tmpdir(), 'mw-research-'))
  return { root, store: createResearchStore((id) => join(root, id)) }
}
const results = [
  { title: 'A', url: 'https://a.com/x' },
  { title: 'B', url: 'https://b.com/' },
]

describe('normaliseQuery', () => {
  it('lowers case and collapses spaces', () => {
    expect(normaliseQuery('  Kinetic   TYPE\ttrends ')).toBe('kinetic type trends')
  })
})

describe('urlsIn', () => {
  it('finds addresses in text and drops trailing punctuation', () => {
    expect(urlsIn('see https://a.com/x, and (http://b.com/y). Also www.c.com no')).toEqual([
      'https://a.com/x',
      'http://b.com/y',
    ])
  })
})

describe('research store', () => {
  it('saves a search and serves it again for the same normalised query', async () => {
    const { store, root } = await make()
    expect(await store.findSearch('g1', 'Kinetic type')).toBeUndefined()
    await store.saveSearch('g1', 'Kinetic type', results)
    const hit = await store.findSearch('g1', '  kinetic   TYPE ')
    expect(hit?.results).toEqual(results)
    expect(hit?.query).toBe('Kinetic type')
    expect(await readdir(join(root, 'g1', 'research'))).toHaveLength(1)
    expect(await store.findSearch('g2', 'Kinetic type')).toBeUndefined()
  })
  it('lists the last 5 queries, newest first, text only', async () => {
    const { store } = await make()
    for (let i = 0; i < 7; i++) await store.saveSearch('g', `query number ${i}`, results)
    const last = await store.lastQueries('g', 5)
    expect(last).toHaveLength(5)
    expect(last[0]).toBe('query number 6')
    expect(await store.lastQueries('none', 5)).toEqual([])
  })
  it('saves a page and serves it again', async () => {
    const { store, root } = await make()
    await store.savePage('g', { url: 'https://a.com/x', title: 'T', markdown: 'text' })
    expect((await store.findPage('g', 'https://a.com/x'))?.markdown).toBe('text')
    expect(await store.findPage('g', 'https://a.com/other')).toBeUndefined()
    expect(await readdir(join(root, 'g', 'research', 'pages'))).toHaveLength(1)
  })
  it('knows which sources it saved, for opening them', async () => {
    const { store } = await make()
    await store.saveSearch('g', 'q one', results)
    await store.savePage('g', { url: 'https://c.com/p', title: 'T', markdown: 'm' })
    expect(await store.hasSource('g', 'https://a.com/x')).toBe(true)
    expect(await store.hasSource('g', 'https://c.com/p')).toBe(true)
    expect(await store.hasSource('g', 'https://evil.com/')).toBe(false)
    expect(await store.hasSource('other', 'https://a.com/x')).toBe(false)
  })
  it('allows an address from this generation’s search or from the user, nothing else', async () => {
    const { store } = await make()
    await store.saveSearch('g', 'q one', results)
    const user = ['please read https://u.com/a#top']
    expect(await store.isAllowedAddress('g', 'https://a.com/x', [])).toBe(true)
    expect(await store.isAllowedAddress('g', 'https://u.com/a', user)).toBe(true)
    expect(await store.isAllowedAddress('g', 'https://u.com/b', user)).toBe(false)
    expect(await store.isAllowedAddress('g', 'https://made-up.com/', user)).toBe(false)
  })
  it('ignores a damaged saved file', async () => {
    const { store, root } = await make()
    await store.saveSearch('g', 'q one', results)
    const { writeFile } = await import('node:fs/promises')
    const [file] = await readdir(join(root, 'g', 'research'))
    await writeFile(join(root, 'g', 'research', file ?? ''), '{broken')
    expect(await store.findSearch('g', 'q one')).toBeUndefined()
    expect(await store.lastQueries('g', 5)).toEqual([])
  })
})
