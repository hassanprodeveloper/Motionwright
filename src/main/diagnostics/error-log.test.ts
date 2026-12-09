import { describe, expect, it } from 'vitest'
import { createErrorLog } from './error-log'

describe('createErrorLog', () => {
  it('keeps the newest lines up to its capacity, oldest first', () => {
    const log = createErrorLog(3)
    for (const n of [1, 2, 3, 4]) log.add(`e${n}`)
    expect(log.lines()).toEqual(['e2', 'e3', 'e4'])
  })
  it('keeps only the first line of a multi-line message (no stack traces)', () => {
    const log = createErrorLog()
    log.add('boom\n    at secret/path.js:1:1')
    expect(log.lines()).toEqual(['boom'])
  })
})
