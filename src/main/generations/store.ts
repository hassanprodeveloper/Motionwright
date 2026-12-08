import { randomUUID } from 'node:crypto'
import { appendFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { MessageBlock } from '@shared/blocks'
import { Generation, GenerationSettings } from '@shared/generation'
import type { DestinationId, Kind } from '@shared/generation'

const ChatEntry = z.discriminatedUnion('op', [
  z.object({ op: z.literal('add'), block: MessageBlock }),
  z.object({ op: z.literal('patch'), id: z.string(), patch: z.record(z.string(), z.unknown()) }),
])
export type ChatEntry = z.infer<typeof ChatEntry>

export type NewGeneration = { kind: Kind; destination: DestinationId; title: string }

export type GenerationStore = {
  /** Folder holding a generation's state files. */
  folder: (id: string) => string
  create: (input: NewGeneration) => Promise<Generation>
  list: () => Promise<Generation[]>
  get: (id: string) => Promise<Generation | undefined>
  saveSessionId: (id: string, sessionId: string | undefined) => Promise<void>
  readSettings: (id: string) => Promise<GenerationSettings>
  writeSettings: (id: string, settings: GenerationSettings) => Promise<void>
  readBrief: (id: string) => Promise<string>
  appendDecision: (id: string, text: string) => Promise<void>
  readDecisions: (id: string) => Promise<string[]>
  appendFeedback: (id: string, text: string) => Promise<void>
  readFeedback: (id: string) => Promise<string[]>
  appendChat: (id: string, entry: ChatEntry) => Promise<void>
  readChat: (id: string) => Promise<MessageBlock[]>
}

const lines = (text: string): string[] =>
  text
    .split('\n')
    .filter((l) => l.startsWith('- '))
    .map((l) => l.slice(2))

/** Per-generation state files (ADR 0011): the agent's memory lives here, not only in the CLI session. */
export function createGenerationStore(root: string): GenerationStore {
  const dir = (id: string): string => join(root, id)
  const file = (id: string, name: string): string => join(dir(id), name)
  const readText = (id: string, name: string): Promise<string> => readFile(file(id, name), 'utf8')

  const get = async (id: string): Promise<Generation | undefined> => {
    try {
      return Generation.parse(JSON.parse(await readText(id, 'generation.json')))
    } catch {
      return undefined
    }
  }

  const write = (g: Generation): Promise<void> =>
    writeFile(file(g.id, 'generation.json'), JSON.stringify(g, null, 2))

  return {
    folder: dir,
    get,
    create: async (input) => {
      const generation = Generation.parse({
        id: randomUUID(),
        title: input.title,
        kind: input.kind,
        destination: input.destination,
        createdAt: new Date().toISOString(),
      })
      await mkdir(dir(generation.id), { recursive: true })
      await write(generation)
      const settings = GenerationSettings.parse({
        kind: input.kind,
        destination: input.destination,
      })
      await writeFile(file(generation.id, 'settings.json'), JSON.stringify(settings, null, 2))
      for (const name of ['brief.md', 'decisions.md', 'feedback.md', 'chat.ndjson'])
        await writeFile(file(generation.id, name), '')
      return generation
    },
    list: async () => {
      const ids = await readdir(root).catch(() => [])
      const all = await Promise.all(ids.map(get))
      return all
        .filter((g): g is Generation => g !== undefined)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id))
    },
    saveSessionId: async (id, sessionId) => {
      const g = await get(id)
      if (g) await write({ ...g, sessionId })
    },
    readSettings: async (id) =>
      GenerationSettings.parse(JSON.parse(await readText(id, 'settings.json'))),
    writeSettings: (id, settings) =>
      writeFile(
        file(id, 'settings.json'),
        JSON.stringify(GenerationSettings.parse(settings), null, 2),
      ),
    readBrief: (id) => readText(id, 'brief.md'),
    appendDecision: (id, text) => appendFile(file(id, 'decisions.md'), `- ${oneLine(text)}\n`),
    readDecisions: async (id) => lines(await readText(id, 'decisions.md')),
    appendFeedback: (id, text) => appendFile(file(id, 'feedback.md'), `- ${oneLine(text)}\n`),
    readFeedback: async (id) => lines(await readText(id, 'feedback.md')),
    appendChat: (id, entry) => appendFile(file(id, 'chat.ndjson'), `${JSON.stringify(entry)}\n`),
    readChat: async (id) => {
      const blocks: MessageBlock[] = []
      for (const line of (await readText(id, 'chat.ndjson')).split('\n').filter(Boolean)) {
        const entry = ChatEntry.parse(JSON.parse(line))
        if (entry.op === 'add') blocks.push(entry.block)
        else {
          const i = blocks.findIndex((b) => b.id === entry.id)
          const current = blocks[i]
          if (current) blocks[i] = MessageBlock.parse({ ...current, ...entry.patch })
        }
      }
      return blocks
    },
  }
}

const oneLine = (text: string): string => text.replace(/\s+/g, ' ').trim()
