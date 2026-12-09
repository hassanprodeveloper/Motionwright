import { randomUUID } from 'node:crypto'
import { appendFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { z } from 'zod'
import { MessageBlock } from '@shared/blocks'
import { RenameInput } from '@shared/gallery'
import { Generation, GenerationSettings, type DestinationId, type Kind } from '@shared/generation'
import { presetOf } from '@shared/presets'
import { writeSnapshot } from '../presets/snapshot'
import { createGenerationTrash } from './trash'

export const ChatEntry = z.discriminatedUnion('op', [
  z.object({ op: z.literal('add'), block: MessageBlock }),
  z.object({ op: z.literal('patch'), id: z.string(), patch: z.record(z.string(), z.unknown()) }),
])
export type ChatEntry = z.infer<typeof ChatEntry>

export type NewGeneration = {
  kind: Kind
  destination: DestinationId
  title: string
  /** Start inside this collection (spec 015). */
  collectionId?: string
}

export type GenerationStore = {
  /** Folder holding a generation's state files. */
  folder: (id: string) => string
  create: (input: NewGeneration) => Promise<Generation>
  list: () => Promise<Generation[]>
  get: (id: string) => Promise<Generation | undefined>
  /** Changes the title (trimmed, 1 to 80 characters). */
  rename: (id: string, title: string) => Promise<Generation>
  /** Sets or clears the collection of a generation; nothing else about it changes. */
  setCollection: (id: string, collectionId: string | undefined) => Promise<Generation>
  /** Moves the whole folder to the trash and returns the trash id. */
  moveToTrash: (id: string) => Promise<string>
  /** Brings a trashed generation back. */
  restoreFromTrash: (trashId: string) => Promise<Generation>
  saveSessionId: (id: string, sessionId: string | undefined) => Promise<void>
  readSettings: (id: string) => Promise<GenerationSettings>
  writeSettings: (id: string, settings: GenerationSettings) => Promise<void>
  readBrief: (id: string) => Promise<string>
  writeBrief: (id: string, text: string) => Promise<void>
  appendDecision: (id: string, text: string) => Promise<void>
  readDecisions: (id: string) => Promise<string[]>
  appendFeedback: (id: string, text: string) => Promise<void>
  readFeedback: (id: string) => Promise<string[]>
  appendChat: (id: string, entry: ChatEntry) => Promise<void>
  readChat: (id: string) => Promise<MessageBlock[]>
}

/** Rebuilds the chat from `chat.ndjson` text: an `add` appends a block, a `patch` changes one. */
export function foldChat(text: string): MessageBlock[] {
  const blocks: MessageBlock[] = []
  for (const line of text.split('\n').filter(Boolean)) {
    const entry = ChatEntry.parse(JSON.parse(line))
    if (entry.op === 'add') blocks.push(entry.block)
    else {
      const i = blocks.findIndex((b) => b.id === entry.id)
      const current = blocks[i]
      if (current) blocks[i] = MessageBlock.parse({ ...current, ...entry.patch })
    }
  }
  return blocks
}

const lines = (text: string): string[] =>
  text
    .split('\n')
    .filter((l) => l.startsWith('- '))
    .map((l) => l.slice(2))

/** Per-generation state files (ADR 0011): the agent's memory lives here, not only in the CLI session. */
export function createGenerationStore(
  root: string,
  trashRoot: string = join(dirname(root), 'trash'),
): GenerationStore {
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

  const trash = createGenerationTrash(root, trashRoot)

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
        ...(input.collectionId ? { collectionId: input.collectionId } : {}),
      })
      await mkdir(dir(generation.id), { recursive: true })
      await write(generation)
      const settings = GenerationSettings.parse({
        kind: input.kind,
        destination: input.destination,
      })
      await writeFile(file(generation.id, 'settings.json'), JSON.stringify(settings, null, 2))
      await writeSnapshot(dir(generation.id), presetOf(input.destination))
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
    rename: async (id, title) => {
      const g = await get(id)
      if (!g) throw new Error('This generation does not exist.')
      const renamed = { ...g, title: RenameInput.shape.title.parse(title) }
      await write(renamed)
      return renamed
    },
    setCollection: async (id, collectionId) => {
      const g = await get(id)
      if (!g) throw new Error('This generation does not exist.')
      const next: Generation = { ...g, collectionId }
      if (!collectionId) delete next.collectionId
      await write(next)
      return next
    },
    moveToTrash: trash.move,
    restoreFromTrash: async (trashId) => {
      const id = await trash.restore(trashId)
      const g = await get(id)
      if (!g) throw new Error('The restored generation is unreadable.')
      return g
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
    writeBrief: (id, text) => writeFile(file(id, 'brief.md'), text),
    appendDecision: (id, text) => appendFile(file(id, 'decisions.md'), `- ${oneLine(text)}\n`),
    readDecisions: async (id) => lines(await readText(id, 'decisions.md')),
    appendFeedback: (id, text) => appendFile(file(id, 'feedback.md'), `- ${oneLine(text)}\n`),
    readFeedback: async (id) => lines(await readText(id, 'feedback.md')),
    appendChat: (id, entry) => appendFile(file(id, 'chat.ndjson'), `${JSON.stringify(entry)}\n`),
    readChat: async (id) => foldChat(await readText(id, 'chat.ndjson')),
  }
}

const oneLine = (text: string): string => text.replace(/\s+/g, ' ').trim()
