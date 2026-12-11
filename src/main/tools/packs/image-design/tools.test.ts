import { existsSync } from 'node:fs'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fakeToolContext } from '../../../verify/testing/fake-context'
import { fakeHost } from '../../../verify/testing/fake-host'
import { runTool } from '../../../verify/testing/run-tool'
import { createImageDesignPack } from '.'

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
)
const index = {
  path: 'index.html',
  content: '<html><body><img src="assets/face.png"></body></html>',
}

const pack = createImageDesignPack(fakeHost())

/** A context whose library holds element `el1` (a 1x1 PNG named "Me"). */
async function withElement() {
  const file = join(await mkdtemp(join(tmpdir(), 'mw-lib-')), 'me.png')
  await writeFile(file, PNG)
  const el1 = {
    id: 'el1',
    kind: 'image',
    name: 'Me',
    file,
    source: 'upload',
    tags: [],
    createdAt: '2026-12-11T10:00:00.000Z',
  } as const
  return fakeToolContext({ elements: { el1: { ...el1, tags: [] } } })
}

describe('AC-17 image_write', () => {
  it('writes the files, records the target and places @-mentioned images in assets/', async () => {
    const ctx = await withElement()
    const o = await runTool(
      pack,
      'image_write',
      {
        name: 'thumb',
        target: 'youtube-thumbnail',
        files: [index],
        elements: [{ ref: { id: 'el1', kind: 'image' }, as: 'face.png' }],
      },
      ctx,
    )
    expect(o.status).toBe('ok')
    if (o.status !== 'ok') return
    expect(o.summary).toContain('assets/face.png (1x1)')
    expect(o.summary).toContain('1280x720')
    const root = join(ctx.sessionDir, 'work', 'image', 'thumb')
    expect(JSON.parse(await readFile(join(root, 'design.json'), 'utf8'))).toEqual({
      target: 'youtube-thumbnail',
    })
    expect(await readFile(join(root, 'assets', 'face.png'))).toEqual(PNG)
  })
  it('an unknown element is an error naming it, and nothing is written', async () => {
    const ctx = await withElement()
    const o = await runTool(
      pack,
      'image_write',
      {
        name: 'thumb',
        target: 'poster',
        files: [index],
        elements: [{ ref: { id: 'gone', kind: 'image' } }],
      },
      ctx,
    )
    expect(o).toMatchObject({ status: 'error', error: expect.stringContaining('gone') })
    expect(existsSync(join(ctx.sessionDir, 'work', 'image', 'thumb', 'index.html'))).toBe(false)
  })
})

describe('AC-18 image_export', () => {
  it('enqueues an export on the still lane with the target and default format', async () => {
    const ctx = await fakeToolContext()
    await runTool(
      pack,
      'image_write',
      { name: 'thumb', target: 'youtube-thumbnail', files: [index] },
      ctx,
    )
    expect(
      await runTool(pack, 'image_export', { name: 'thumb', title: 'Launch thumbnail' }, ctx),
    ).toMatchObject({ status: 'queued' })
    expect(ctx.enqueued[0]).toMatchObject({
      lane: 'still',
      kind: 'image.export',
      waitedOn: true,
      label: 'Exporting Launch thumbnail',
      payload: {
        sessionId: ctx.session.id,
        name: 'thumb',
        title: 'Launch thumbnail',
        target: 'youtube-thumbnail',
        format: 'png',
      },
    })
  })
  it('refuses a format the target does not allow, and a folder without a design', async () => {
    const ctx = await fakeToolContext()
    await runTool(
      pack,
      'image_write',
      { name: 'thumb', target: 'youtube-thumbnail', files: [index] },
      ctx,
    )
    expect(
      await runTool(pack, 'image_export', { name: 'thumb', title: 'T', format: 'pdf' }, ctx),
    ).toMatchObject({ status: 'error', fix: expect.stringMatching(/png.*jpg/) })
    expect(await runTool(pack, 'image_export', { name: 'other', title: 'T' }, ctx)).toMatchObject({
      status: 'error',
      fix: expect.stringContaining('image_write'),
    })
    expect(ctx.enqueued).toEqual([])
  })
})
