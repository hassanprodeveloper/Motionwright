import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { request, runGuardContract } from './contract-suite'
import { createCraftGuard } from './craft'

const good = `<!doctype html><html><head><style>
  body { background: #14161c; font-family: Inter, sans-serif }
  h1 { color: #f4f1ea; font-size: 120px }
</style></head><body><h1>Launch</h1></body></html>`
const bad = `<!doctype html><html><head><style>
  h1 { color: #777777; background: #888888; font-size: 20px }
</style></head><body><h1>Launch 🚀</h1></body></html>`

const dirWith = async (files: Record<string, string>): Promise<string> => {
  const dir = await mkdtemp(join(tmpdir(), 'mw-craft-'))
  for (const [name, content] of Object.entries(files)) {
    await mkdir(join(dir, name, '..'), { recursive: true })
    await writeFile(join(dir, name), content)
  }
  return dir
}

runGuardContract('CraftGuard', {
  clean: async () => ({
    guard: createCraftGuard(),
    compositionDir: await dirWith({ 'index.html': good }),
  }),
  flagged: async () => ({
    guard: createCraftGuard(),
    compositionDir: await dirWith({ 'index.html': bad }),
  }),
})

describe('CraftGuard', () => {
  it('runs every rule on a flawed composition', async () => {
    const findings = await createCraftGuard().check(request(await dirWith({ 'index.html': bad })))
    expect(findings.map((f) => f.code).sort()).toEqual([
      'craft_emoji_icon',
      'craft_low_contrast',
      'craft_small_text',
    ])
  })
  it('also reads linked stylesheets and other pages in sub folders', async () => {
    const dir = await dirWith({
      'index.html': good,
      'css/theme.css': 'p { font-size: 10px }',
    })
    const findings = await createCraftGuard().check(request(dir))
    expect(findings).toMatchObject([{ code: 'craft_small_text', file: 'css/theme.css' }])
  })
  it('finds nothing in a folder without html or css', async () => {
    expect(await createCraftGuard().check(request(await dirWith({ 'a.txt': 'x' })))).toEqual([])
  })
})
