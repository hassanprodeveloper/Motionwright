import { mkdtemp, readFile, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { DESIGN_NOTES_MAX, NOTE_LINE_MAX } from '@shared/design-brief'
import { appendDesignNote, readDesignNotes } from './notes'

let dir: string
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-notes-'))
})

describe('design notes', () => {
  it('reads nothing when the file does not exist', async () => {
    expect(await readDesignNotes(dir)).toEqual([])
  })
  it('appends one line per note, in order, on a single line each', async () => {
    await appendDesignNote(dir, 'Accent is ember orange')
    await appendDesignNote(dir, 'Text\nin the\nmiddle')
    expect(await readDesignNotes(dir)).toEqual(['Accent is ember orange', 'Text in the middle'])
  })
  it('cuts a line over the line cap', async () => {
    await appendDesignNote(dir, 'x'.repeat(NOTE_LINE_MAX + 50))
    expect((await readDesignNotes(dir))[0]).toHaveLength(NOTE_LINE_MAX)
  })
  it('drops the oldest lines when the file would pass the cap', async () => {
    for (let i = 0; i < 40; i++) await appendDesignNote(dir, `${i} ${'y'.repeat(150)}`)
    const text = await readFile(join(dir, 'design-notes.md'), 'utf8')
    expect(text.length).toBeLessThanOrEqual(DESIGN_NOTES_MAX)
    const lines = await readDesignNotes(dir)
    expect(lines.at(-1)).toMatch(/^39 /)
    expect(lines[0]).not.toMatch(/^0 /)
  })
  it('writes atomically: no temporary file is left behind', async () => {
    await appendDesignNote(dir, 'a')
    expect(await readdir(dir)).toEqual(['design-notes.md'])
  })
  it('ignores an empty note', async () => {
    await appendDesignNote(dir, '   ')
    expect(await readDesignNotes(dir)).toEqual([])
  })
})
