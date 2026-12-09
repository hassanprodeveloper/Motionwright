import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { afterEach, describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import { createGenerationStore } from '../generations/store'
import { createMcpBridge } from './mcp-server'
import type { McpBridge } from './mcp-server'
import { createToolHost } from './tools'

let bridge: McpBridge | undefined
afterEach(async () => bridge?.close())

async function connect() {
  const store = createGenerationStore(await mkdtemp(join(tmpdir(), 'mw-mcp-')))
  const id = (await store.create({ kind: 'video', destination: 'ad', title: 'T' })).id
  const blocks: MessageBlock[] = []
  bridge = await createMcpBridge()
  const { url, token } = bridge.register(
    createToolHost({ generationId: id, store, emit: async (b) => void blocks.push(b) }),
  )
  const client = new Client({ name: 't', version: '1' })
  await client.connect(
    new StreamableHTTPClientTransport(new URL(url), {
      requestInit: { headers: { Authorization: `Bearer ${token}` } },
    }),
  )
  return { client, blocks, store, id, url }
}

describe('MCP bridge', () => {
  it('lists exactly the app tools, and no shell-like tool', async () => {
    const { client } = await connect()
    const names = (await client.listTools()).tools.map((t) => t.name).sort()
    expect(names).toEqual([
      'apply_brand',
      'ask_brand_basics',
      'ask_questions',
      'check_platform_metadata',
      'fetch_page',
      'list_attachments',
      'make_music',
      'make_voiceover',
      'note_design',
      'open_panel',
      'read_site_brand',
      'record_decision',
      'record_feedback',
      'render',
      'search_web',
      'show_form',
      'show_plan',
      'update_settings',
      'use_attachment',
      'write_files',
    ])
  })

  it('runs a tool call through the tool host', async () => {
    const { client, blocks } = await connect()
    const r = await client.callTool({
      name: 'show_plan',
      arguments: { title: 'P', summary: 's', steps: [{ title: 'a' }] },
    })
    expect(r.isError).toBeFalsy()
    expect(blocks[0]?.type).toBe('plan')
  })

  it('reports a locked-field attempt as an error and changes nothing', async () => {
    const { client, store, id } = await connect()
    const r = await client.callTool({
      name: 'update_settings',
      arguments: { patch: { kind: 'pdf' } },
    })
    expect(r.isError).toBe(true)
    expect(JSON.stringify(r.content)).toMatch(/locked/i)
    expect((await store.readSettings(id)).kind).toBe('video')
  })

  it('advertises brandKitId in update_settings and reports an unknown kit as an error', async () => {
    const { client } = await connect()
    const ok = await client.callTool({
      name: 'update_settings',
      arguments: { patch: { brandKitId: null } },
    })
    expect(ok.isError).toBeFalsy()
    const bad = await client.callTool({
      name: 'update_settings',
      arguments: { patch: { brandKitId: 'nope' } },
    })
    expect(bad.isError).toBe(true)
    expect(JSON.stringify(bad.content)).toMatch(/unknown brand kit/i)
  })

  it('rejects a missing token and unknown turns', async () => {
    const { url } = await connect()
    expect((await fetch(url, { method: 'POST' })).status).toBe(401)
    expect((await fetch(url.replace(/\/mcp\/.*/, '/mcp/nope'), { method: 'POST' })).status).toBe(
      404,
    )
  })
})
