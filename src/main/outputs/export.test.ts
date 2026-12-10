import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { makeKit } from '../assets/test-kit'
import type { Kit } from '../assets/test-kit'
import { exportOutput } from './export'
import type { ExportDeps } from './export'
import { outputOf } from './fixtures'

let kit: Kit
beforeEach(async () => {
  kit = await makeKit()
})
afterEach(() => kit.cleanup())

function deps(choice: string | undefined, asked: unknown[] = []): ExportDeps {
  return {
    absolutePath: (rel) => join(kit.srcDir, rel),
    dialog: async (o) => {
      asked.push(o)
      return choice
    },
    folder: async () => choice,
  }
}

describe('AC-10 export copies a version where the user picks', () => {
  it('one file: suggests "<title> <vN>.<ext>" and copies the current version', async () => {
    await kit.source('v2/main.png', 'second')
    const asked: unknown[] = []
    const target = join(kit.dataDir, 'out.png')
    const r = await exportOutput(deps(target, asked), outputOf({ n: 2, title: 'Launch: v/2' }))
    expect(r).toEqual({ saved: true })
    expect(asked).toEqual([{ defaultName: 'Launch- v-2 v2.png', extension: 'png' }])
    expect(await readFile(target, 'utf8')).toBe('second')
  })

  it('a chosen older version is exported; an unknown one is refused', async () => {
    await kit.source('v1/main.png', 'first')
    const target = join(kit.dataDir, 'out.png')
    await exportOutput(deps(target), outputOf({ n: 2 }), 'v1')
    expect(await readFile(target, 'utf8')).toBe('first')
    await expect(exportOutput(deps(target), outputOf({ n: 2 }), 'v7')).rejects.toThrow(
      /does not exist/i,
    )
  })

  it('cancel saves nothing', async () => {
    expect(await exportOutput(deps(undefined), outputOf())).toEqual({ saved: false })
  })

  it('several files go into a new "<title> <vN>" folder', async () => {
    await kit.source('v1/doc.pdf')
    await kit.source('v1/p1.png')
    const files = () => ['v1/doc.pdf', 'v1/p1.png']
    await exportOutput(deps(kit.dataDir), outputOf({ kind: 'pdf', title: 'Deck', files }))
    expect((await readdir(join(kit.dataDir, 'Deck v1'))).sort()).toEqual(['doc.pdf', 'p1.png'])
  })
})
