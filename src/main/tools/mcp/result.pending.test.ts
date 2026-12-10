import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { randomUUID } from 'node:crypto'
import { MAX_PREVIEW_BYTES } from '@shared/tools/platform'
import { toMcpResult } from './result'

const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex')

describe('spec 048 outcome → MCP result', () => {
  it('AC-30 sends the outcome as JSON text; isError only for errors, which carry the fix', async () => {
    const ok = await toMcpResult({ status: 'ok', summary: 's', handles: [] }, '/tmp')
    expect(ok.isError).toBe(false)
    expect(ok.content).toHaveLength(1)
    expect(JSON.parse((ok.content[0] as { text: string }).text)).toEqual({
      status: 'ok',
      summary: 's',
      handles: [],
    })
    const queued = await toMcpResult(
      { status: 'queued', summary: 'q', jobId: randomUUID(), position: 2 },
      '/tmp',
    )
    expect(queued.isError).toBe(false)
    const err = await toMcpResult({ status: 'error', error: 'bad', fix: 'do x' }, '/tmp')
    expect(err.isError).toBe(true)
    expect(JSON.parse((err.content[0] as { text: string }).text)).toEqual({
      status: 'error',
      error: 'bad',
      fix: 'do x',
    })
  })

  it('AC-31 attaches a small PNG preview inside the session folder as image content', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-res-'))
    const preview = join(dir, 'p.png')
    await writeFile(preview, PNG)
    const r = await toMcpResult({ status: 'ok', summary: 's', handles: [], preview }, dir)
    expect(r.content[1]).toEqual({
      type: 'image',
      data: PNG.toString('base64'),
      mimeType: 'image/png',
    })
    expect(JSON.stringify(r.content[0])).not.toContain('p.png')
  })

  it('AC-31 skips previews outside the session folder, too large or not PNG', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-res-'))
    const other = await mkdtemp(join(tmpdir(), 'mw-other-'))
    const outside = join(other, 'p.png')
    const big = join(dir, 'big.png')
    const jpg = join(dir, 'p.jpg')
    await writeFile(outside, PNG)
    await writeFile(big, Buffer.alloc(MAX_PREVIEW_BYTES + 1))
    await writeFile(jpg, PNG)
    for (const preview of [outside, big, jpg, join(dir, 'missing.png'), join(dir, '..', 'x.png')]) {
      const r = await toMcpResult({ status: 'ok', summary: 's', handles: [], preview }, dir)
      expect(r.content).toHaveLength(1)
    }
  })
})
