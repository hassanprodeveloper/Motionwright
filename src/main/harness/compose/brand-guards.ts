import { readFile, stat } from 'node:fs/promises'

/** Reads a file only when it is at most `max` bytes, so a huge pick never lands in memory. */
export async function readCapped(path: string, max: number): Promise<Buffer> {
  const info = await stat(path)
  if (!info.isFile()) throw new Error('That is not a file.')
  if (info.size > max) throw new Error('That file is too big.')
  return readFile(path)
}

/** The renderer sends session ids; a path is built from one only after the session is known to exist. */
export async function sessionExists(
  store: { get: (id: string) => Promise<unknown> },
  id: string,
): Promise<boolean> {
  return (await store.get(id)) !== undefined
}
