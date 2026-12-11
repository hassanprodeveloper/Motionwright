import { afterEach, describe, expect, it } from 'vitest'
import { fakePack, fakeTool } from '../catalog/fakes'
import type { HarnessToolServer } from './server'
import { connect, serverFixture } from './server-fixture'

let open: HarnessToolServer | undefined
afterEach(async () => open?.close())

let seenAbort = false
const slow = fakePack('logo', [
  fakeTool('logo_slow', 'logo', {
    run: (_input, ctx) =>
      new Promise((resolve) => {
        ctx.signal.addEventListener('abort', () => {
          seenAbort = true
          resolve({ status: 'error', error: 'stopped' })
        })
      }),
  }),
])

const textOf = (r: unknown) =>
  JSON.parse((r as { content: { text: string }[] }).content[0]?.text ?? 'null')

async function turnWith(loaded: string[]) {
  const { server, addSession } = await serverFixture([slow])
  open = server
  const ac = new AbortController()
  const turn = await server.openTurn(addSession(loaded).id, 'turn-1', ac.signal)
  return { ac, turn, client: await connect(turn.url, turn.token) }
}

describe('spec 048 MCP server: calls', () => {
  it('AC-30 a listed tool runs and answers with the outcome as JSON text', async () => {
    const { client } = await turnWith(['video_create'])
    const r = await client.callTool({ name: 'video_create', arguments: { text: 'launch' } })
    expect(r.isError).toBe(false)
    expect(textOf(r)).toMatchObject({ status: 'ok', summary: 'done' })
  })

  it('AC-30 invalid input answers isError with the fix', async () => {
    const { client } = await turnWith(['video_create'])
    const r = await client.callTool({ name: 'video_create', arguments: { text: 7 } })
    expect(r.isError).toBe(true)
    expect(textOf(r).fix).toMatch(/text/)
  })

  it('AC-32 a tool not listed this turn points to tools_run; unknown and tombstoned names explain', async () => {
    const { client } = await turnWith([])
    const notListed = await client.callTool({ name: 'video_create', arguments: { text: 'x' } })
    expect(notListed.isError).toBe(true)
    expect(textOf(notListed).fix).toMatch(/tools_run/)
    expect(textOf(await client.callTool({ name: 'nope_tool', arguments: {} })).fix).toMatch(
      /tools_find/,
    )
    expect(
      JSON.stringify(textOf(await client.callTool({ name: 'video_render', arguments: {} }))),
    ).toMatch(/video_render_draft/)
  })

  it('AC-30 discovery tools work through the server (find → load → run in one turn)', async () => {
    const { client } = await turnWith([])
    const found = textOf(
      await client.callTool({ name: 'tools_find', arguments: { query: 'youtube thumbnail' } }),
    )
    expect(found.status).toBe('ok')
    const loaded = await client.callTool({
      name: 'tools_load',
      arguments: { names: ['image_write'] },
    })
    expect(loaded.isError).toBe(false)
    const ran = await client.callTool({
      name: 'tools_run',
      arguments: { name: 'image_write', input: { text: 'a' } },
    })
    expect(textOf(ran)).toMatchObject({ status: 'ok' })
  })

  it('AC-33 aborting the turn aborts in-flight calls and drops the turn', async () => {
    const { client, ac, turn } = await turnWith(['logo_slow'])
    seenAbort = false
    const call = client
      .callTool({ name: 'logo_slow', arguments: { text: 'go' } })
      .catch(() => undefined)
    await new Promise((r) => setTimeout(r, 50))
    ac.abort()
    await call
    expect(seenAbort).toBe(true)
    await expect(turn.close()).resolves.toBeUndefined()
  })
})
