import { afterEach, describe, expect, it } from 'vitest'
import { MCP_SERVER_NAME } from '@shared/tools/platform'
import type { HarnessToolServer } from './server'
import { connect, post, serverFixture } from './server-fixture'

let open: HarnessToolServer | undefined
afterEach(async () => open?.close())

describe('spec 048 MCP server: turns and auth', () => {
  it('AC-27 openTurn gives a 127.0.0.1 URL, a fresh token and the sorted allowed tools', async () => {
    const { server, addSession } = await serverFixture()
    open = server
    const s = addSession(['video_render_draft', 'video_create', 'video_render', 'nope_tool'])
    const a = await server.openTurn(s.id, 'turn-1', new AbortController().signal)
    const b = await server.openTurn(s.id, 'turn-1', new AbortController().signal)
    expect(a.serverName).toBe(MCP_SERVER_NAME)
    expect(new URL(a.url).hostname).toBe('127.0.0.1')
    expect(a.token).toMatch(/^[0-9a-f]{48}$/)
    expect(a.token).not.toBe(b.token)
    expect(a.url).not.toBe(b.url)
    expect(a.allowedTools).toEqual([
      'studio_ask_questions',
      'tools_find',
      'tools_load',
      'tools_run',
      'video_create',
      'video_render_draft',
    ])
  })

  it('answers 413 to a request body over 1 MB (security review L1)', async () => {
    const { server, addSession } = await serverFixture()
    open = server
    const turn = await server.openTurn(addSession().id, 'turn-1', new AbortController().signal)
    const res = await fetch(turn.url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        authorization: `Bearer ${turn.token}`,
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'x',
        params: { pad: 'a'.repeat(1_100_000) },
      }),
    })
    expect(res.status).toBe(413)
  })

  it('AC-28 a wrong or missing token is 401; an unknown turn is 404', async () => {
    const { server, addSession } = await serverFixture()
    open = server
    const turn = await server.openTurn(addSession().id, 'turn-1', new AbortController().signal)
    expect((await post(turn.url)).status).toBe(401)
    expect((await post(turn.url, 'f'.repeat(48))).status).toBe(401)
    expect((await post(turn.url.replace(/[^/]+$/, 'nope'), turn.token)).status).toBe(404)
    expect((await post(turn.url, turn.token)).status).toBe(200)
  })

  it('AC-28 a closed or aborted turn is 404; other turns keep working', async () => {
    const { server, addSession } = await serverFixture()
    open = server
    const ac = new AbortController()
    const t1 = await server.openTurn(addSession().id, 'turn-1', ac.signal)
    const t2 = await server.openTurn(addSession().id, 'turn-1', new AbortController().signal)
    const t3 = await server.openTurn(addSession().id, 'turn-1', new AbortController().signal)
    await t1.close()
    ac.abort()
    expect((await post(t1.url, t1.token)).status).toBe(404)
    await t3.close()
    expect((await post(t3.url, t3.token)).status).toBe(404)
    expect((await post(t2.url, t2.token)).status).toBe(200)
    expect((await post(t2.url, t1.token)).status).toBe(401)
  })

  it('AC-29 tools/list is exactly the allowed tools, with JSON Schema input, fixed for the turn', async () => {
    const { server, addSession, sessions } = await serverFixture()
    open = server
    const s = addSession(['video_render_old'])
    const turn = await server.openTurn(s.id, 'turn-1', new AbortController().signal)
    sessions.set(s.id, {
      ...s,
      state: { ...s.state, loadedTools: ['video_render_old', 'video_create'] },
    })
    const client = await connect(turn.url, turn.token)
    const tools = (await client.listTools()).tools
    expect(tools.map((t) => t.name)).toEqual(turn.allowedTools)
    expect(tools.map((t) => t.name)).not.toContain('video_create')
    const old = tools.find((t) => t.name === 'video_render_old')
    expect(old?.description).toMatch(/^Deprecated, use video_render_draft\./)
    expect(old?.inputSchema).toMatchObject({
      type: 'object',
      properties: { text: { type: 'string' } },
    })
    await client.close()
  })
})
