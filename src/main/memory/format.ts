import { parse, stringify } from 'yaml'
import { Memory } from '@shared/memory'

const FRONT = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/

/** One memory as file text: YAML front matter, then the body. */
export const formatMemory = (m: Memory): string => {
  const { body, ...front } = m
  return `---\n${stringify(front).trimEnd()}\n---\n\n${body}\n`
}

/** Parses file text back into a Memory; throws a plain Error when the file is broken. */
export const parseMemory = (text: string): Memory => {
  const match = FRONT.exec(text.replace(/\r\n/g, '\n'))
  if (!match) throw new Error('No front matter found.')
  let front: unknown
  try {
    front = parse(match[1] ?? '')
  } catch {
    throw new Error('The front matter is not valid YAML.')
  }
  const result = Memory.safeParse({ ...(front as object), body: (match[2] ?? '').trim() })
  if (!result.success)
    throw new Error(result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '))
  return result.data
}
