import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { AppSettings } from '@shared/ipc/harness/contract-app'
import type { ChatBlock } from '@shared/chat-blocks'
import { createAppSettings } from '../../boot/app-settings'
import { createFakeEngine } from '../../engine/fake'
import type { FakeEngine, FakeStep } from '../../engine/fake'
import type { EngineTurnInput } from '../../engine/port'
import { FAKE_MODULES, fakeHost } from '../../verify/testing/fake-host'
import { createHarness } from './index'
import type { HarnessDeps, Native } from './types'

type Script = FakeStep[] | ((turn: EngineTurnInput, index: number) => FakeStep[])

const native: Native = {
  imageTools: { thumbnail: () => undefined, fit: () => undefined },
  saveFile: async () => undefined,
  chooseFolder: async () => undefined,
  exportTarget: async () => undefined,
  pickElementFiles: async () => [],
  pickImages: async () => [],
  probe: async () => ({ seconds: 1, hasAudio: true, hasVideo: true }),
}

/** Calls a harness tool over the real MCP server, like the Claude CLI would. */
const callOverMcp: NonNullable<Parameters<typeof createFakeEngine>[1]>['callTool'] = async (
  mcp,
  tool,
  input,
) => {
  const client = new Client({ name: 'e2e', version: '1' })
  await client.connect(
    new StreamableHTTPClientTransport(new URL(mcp.url), {
      requestInit: { headers: { Authorization: `Bearer ${mcp.token}` } },
    }),
  )
  try {
    const r = await client.callTool({ name: tool, arguments: input as Record<string, unknown> })
    const text = (r.content as { type: string; text?: string }[])
      .map((c) => c.text ?? '')
      .join('\n')
    return { ok: r.isError !== true, text }
  } finally {
    await client.close()
  }
}

/** A real harness on a temp folder with a scripted fake engine and a fake process host. */
export async function buildKit(
  script: Script,
  extra: Partial<HarnessDeps> = {},
  host: ReturnType<typeof fakeHost> = fakeHost(),
) {
  const root = await mkdtemp(join(tmpdir(), 'mw-e2e-'))
  const fake: FakeEngine = createFakeEngine(script, { callTool: callOverMcp })
  const settings = createAppSettings({
    read: async () => AppSettings.parse({}),
    write: async () => {},
  })
  await settings.load()
  const harness = await createHarness({
    dataDir: join(root, 'data'),
    root,
    appVersion: 'test',
    push: () => undefined,
    settings,
    modules: { pathOf: async (id) => FAKE_MODULES[id] },
    engineSetup: {} as never,
    // Sessions use the 'claude-cli' engine id; the fake runs in its place.
    engines: [{ ...fake, capabilities: { ...fake.capabilities, id: 'claude-cli' } }],
    host,
    native,
    appInfo: () => ({ name: 'Motionwright', version: 'test', platform: 'test' }),
    log: () => undefined,
    throttleMs: 0,
    ...extra,
  })
  await harness.start()
  const h = harness.handlers
  const create = async (text: string): Promise<string> =>
    (await h['sessions:create']({ message: { kind: 'text', text } })).session.id
  const send = (id: string, text: string) =>
    h['chat:send']({ id, message: { kind: 'text', text }, mode: 'queue' })
  const blocks = async (id: string): Promise<ChatBlock[]> => (await harness.chat.read(id)).blocks
  return { root, fake, host, harness, h, create, send, blocks, settings }
}

/** Polls until `check` is truthy (jobs run in the background). */
export async function until<T>(check: () => Promise<T | false | undefined>): Promise<T> {
  for (let i = 0; i < 400; i++) {
    const value = await check()
    if (value) return value
    await new Promise((r) => setTimeout(r, 10))
  }
  throw new Error('Timed out waiting for the harness.')
}
