import { access } from 'node:fs/promises'
import { CloneError, LINE_ID } from './clone-port'
import type { CloneRequest } from './clone-port'

/** Checks a request before any engine starts. Throws a CloneError with a plain reason. */
export async function checkCloneRequest(r: CloneRequest): Promise<void> {
  if (r.signal?.aborted) throw new CloneError('Cancelled', 'Speaking was cancelled.')
  if (r.lines.length === 0) throw new CloneError('EngineFailed', 'There are no lines to speak.')
  if (!Number.isInteger(r.takes) || r.takes < 1)
    throw new CloneError('EngineFailed', 'Takes must be a whole number of at least 1.')
  for (const line of r.lines) {
    if (!LINE_ID.test(line.id))
      throw new CloneError('EngineFailed', `"${line.id}" is not a usable line id.`)
    if (line.text.trim() === '')
      throw new CloneError('EngineFailed', `Line "${line.id}" has no words to speak.`)
  }
  try {
    await access(r.reference)
  } catch {
    throw new CloneError('ReferenceMissing', `The reference voice file is missing: ${r.reference}`)
  }
}
