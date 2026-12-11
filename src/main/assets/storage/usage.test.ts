import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { SID, makeKit } from '../test-kit'
import type { Kit } from '../test-kit'
import { classify, computeUsage } from './usage'

const OID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const current = (sid: string, oid: string) => (sid === SID && oid === OID ? 'v2' : undefined)
const out = (...rest: string[]) => ['data', 'sessions', SID, 'outputs', OID, ...rest]

describe('AC-34 every byte is counted in one category', () => {
  it.each([
    [out('v2', 'a.png'), 'outputs'],
    [out('v1', 'a.png'), 'history'],
    [out('output.json'), 'sessions'],
    [['data', 'sessions', SID, 'chat.ndjson'], 'sessions'],
    [['data', 'sessions', SID, 'attachments', 'x.png'], 'attachments'],
    [['data', 'library', 'logo', 'e', 'l.svg'], 'library'],
    [['data', 'trash', 't1', 'content', 'f'], 'trash'],
    [['tools', 'ffmpeg', '1.0', 'bin'], 'modules'],
    [['tools', 'state.json'], 'other'],
    [['data', 'collections', 'c.json'], 'other'],
  ])('%j is %s', (segments, category) => {
    expect(classify(segments, current)).toBe(category)
  })
})

let kit: Kit
beforeEach(async () => {
  kit = await makeKit()
})
afterEach(() => kit.cleanup())

const put = async (rel: string, bytes: number) => {
  const path = join(kit.dataDir, '..', rel)
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, 'x'.repeat(bytes))
}

describe('AC-35 usage shows a session → output → version tree', () => {
  it('sums bytes per category, per module and per version', async () => {
    await put(`data/sessions/${SID}/chat.ndjson`, 5)
    await put(`data/sessions/${SID}/outputs/${OID}/v1/a.png`, 10)
    await put(`data/sessions/${SID}/outputs/${OID}/v2/a.png`, 20)
    await put('data/library/image/e/i.png', 7)
    await put('tools/ffmpeg/bin', 100)
    const usage = await computeUsage({
      root: join(kit.dataDir, '..'),
      sessionTitles: new Map([[SID, 'Channel refresh']]),
      outputs: new Map([[`${SID}/${OID}`, { title: 'Thumb', current: 'v2' }]]),
    })
    expect(usage.categories).toMatchObject({
      outputs: 20,
      history: 10,
      sessions: 5,
      library: 7,
      modules: 100,
    })
    expect(usage.modules).toEqual([{ id: 'ffmpeg', bytes: 100 }])
    const [session] = usage.sessions
    expect(session).toMatchObject({ id: SID, title: 'Channel refresh', own: 5 })
    expect(session?.outputs).toEqual([
      {
        id: OID,
        title: 'Thumb',
        current: 20,
        history: 10,
        versions: expect.arrayContaining([
          { id: 'v1', bytes: 10, isCurrent: false },
          { id: 'v2', bytes: 20, isCurrent: true },
        ]),
      },
    ])
  })
})
