import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import type { Session } from '@shared/sessions'
import { fakeContext, fakeSession } from '../catalog/fakes'
import { discoveryFixture } from '../discovery/fixture'
import type { PackDefinition } from '../types'
import { createToolServer } from './server'
import type { HarnessToolServer } from './server'

/** A tool server over the discovery fixture, with sessions kept in memory (spec 048 tests). */
export async function serverFixture(extra: PackDefinition[] = []) {
  const { registry, catalog } = discoveryFixture(['speech'], extra)
  const sessions = new Map<string, Session>()
  const server: HarnessToolServer = await createToolServer({
    registry,
    catalog,
    loadSession: async (id) => {
      const s = sessions.get(id)
      if (!s) throw new Error(`no session ${id}`)
      return s
    },
    contextFor: async (id, _turnId, signal) => {
      const s = sessions.get(id)
      if (!s) throw new Error(`no session ${id}`)
      const { ctx } = fakeContext(s)
      const update = ctx.updateState
      ctx.signal = signal
      ctx.updateState = async (patch) => {
        const next = await update(patch)
        sessions.set(id, next)
        return next
      }
      return ctx
    },
  })
  const addSession = (loaded: string[] = []) => {
    const s = fakeSession(loaded)
    sessions.set(s.id, s)
    return s
  }
  return { server, sessions, addSession }
}

export async function connect(url: string, token: string): Promise<Client> {
  const client = new Client({ name: 'test', version: '1' })
  await client.connect(
    new StreamableHTTPClientTransport(new URL(url), {
      requestInit: { headers: { Authorization: `Bearer ${token}` } },
    }),
  )
  return client
}

/** A raw POST to an MCP URL, for auth checks without the client. */
export const post = (url: string, token?: string) =>
  fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }),
  })
