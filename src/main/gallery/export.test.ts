import { mkdir, mkdtemp, readFile, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { GenerationSettings } from '@shared/generation'
import { createGenerationStore } from '../generations/store'
import type { GenerationStore } from '../generations/store'
import { createVersionStore } from '../versions/store'
import type { VersionStore } from '../versions/store'
import { exportVideo } from './export'
import type { SaveDialog } from './export'

let generations: GenerationStore
let versions: VersionStore
let target: string
let asked: { defaultName: string }[]
let dialog: SaveDialog

beforeEach(async () => {
  const root = await mkdtemp(join(tmpdir(), 'mw-export-'))
  generations = createGenerationStore(join(root, 'generations'))
  versions = createVersionStore(generations.folder)
  await mkdir(join(root, 'generations'), { recursive: true })
  target = join(root, 'saved.mp4')
  asked = []
  dialog = async (options) => {
    asked.push(options)
    return target
  }
})

async function made(title: string, final: boolean) {
  const g = await generations.create({ kind: 'video', destination: 'ad', title })
  await mkdir(versions.compositionDir(g.id), { recursive: true })
  const dir = versions.tempDir(g.id, 'j')
  await mkdir(dir, { recursive: true })
  const settings = GenerationSettings.parse({ kind: 'video', destination: 'ad' })
  const save = async (text: string) => {
    await writeFile(join(dir, 'draft.mp4'), text)
    await versions.saveDraft({
      generationId: g.id,
      rendered: join(dir, 'draft.mp4'),
      settings,
      brief: '',
    })
  }
  await save('draft one')
  if (final) {
    await writeFile(join(dir, 'output.mp4'), 'final one')
    await versions.saveFinal({ generationId: g.id, rendered: join(dir, 'output.mp4') })
  }
  return { g, save }
}
const deps = () => ({ generations, versions, dialog })

describe('exportVideo', () => {
  it('saves the final video to the chosen path', async () => {
    const { g } = await made('Teaser', true)
    expect(await exportVideo(deps(), g.id)).toEqual({ saved: true })
    expect(await readFile(target, 'utf8')).toBe('final one')
  })

  it('saves the draft when there is no final', async () => {
    const { g } = await made('Teaser', false)
    await exportVideo(deps(), g.id)
    expect(await readFile(target, 'utf8')).toBe('draft one')
  })

  it('proposes a safe file name from the title and version', async () => {
    const { g } = await made('Big/Launch: "2026"?', true)
    await exportVideo(deps(), g.id)
    expect(asked[0]?.defaultName).toBe('Big-Launch- -2026 v1.mp4')
  })

  it('exports an older version when asked', async () => {
    const { g, save } = await made('Teaser', true)
    await save('draft two')
    await exportVideo(deps(), g.id, 'v1')
    expect(await readFile(target, 'utf8')).toBe('final one')
    await exportVideo(deps(), g.id)
    expect(await readFile(target, 'utf8')).toBe('draft two')
  })

  it('writes nothing and reports not saved when the user cancels', async () => {
    const { g } = await made('Teaser', true)
    dialog = async () => undefined
    expect(await exportVideo(deps(), g.id)).toEqual({ saved: false })
    await expect(stat(target)).rejects.toThrow()
  })

  it('refuses when there is no video or no such version', async () => {
    const empty = await generations.create({ kind: 'video', destination: 'ad', title: 'E' })
    await expect(exportVideo(deps(), empty.id)).rejects.toThrow(/no video/i)
    const { g } = await made('T', false)
    await expect(exportVideo(deps(), g.id, 'v9')).rejects.toThrow(/v9/)
    expect(asked).toHaveLength(0)
  })
})
