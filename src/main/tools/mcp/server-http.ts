import { timingSafeEqual } from 'node:crypto'
import type { IncomingMessage } from 'node:http'
import type { Session } from '@shared/sessions'
import type { ToolCatalog } from '../catalog'

/** Largest request body the server reads (security review L1). */
export const MAX_BODY_BYTES = 1_000_000

export class BodyTooLargeError extends Error {}

export const readBody = async (req: IncomingMessage): Promise<unknown> => {
  const chunks: Buffer[] = []
  let size = 0
  for await (const c of req) {
    size += (c as Buffer).length
    if (size > MAX_BODY_BYTES) throw new BodyTooLargeError()
    chunks.push(c as Buffer)
  }
  const text = Buffer.concat(chunks).toString('utf8')
  return text ? JSON.parse(text) : undefined
}

export const authorized = (header: string | undefined, token: Buffer): boolean => {
  const given = Buffer.from(header?.replace(/^Bearer /, '') ?? '')
  return given.length === token.length && timingSafeEqual(given, token)
}

/** Core (discovery included) + live loaded tools, sorted; unknown or tombstoned loaded names dropped. */
export const allowedFor = (
  catalog: ToolCatalog,
  session: Session,
  hidden: readonly string[] = [],
): string[] =>
  [
    ...new Set([
      ...catalog.core().map((m) => m.name),
      ...session.state.loadedTools.filter((n) => catalog.get(n) !== undefined),
    ]),
  ]
    .filter((n) => !hidden.includes(n))
    .sort()
