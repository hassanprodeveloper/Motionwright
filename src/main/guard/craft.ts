import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { buildInput } from './craft-rules/input'
import { craftRules } from './craft-rules'
import type { DesignGuard } from './port'

const MAX_FILES = 20
const isPage = (name: string): boolean => /\.(html?|css)$/i.test(name)

/** Our own design rules over the composition's static HTML and CSS. No browser, no model (ADR 0001). */
export function createCraftGuard(): DesignGuard {
  return {
    name: 'craft',
    check: async ({ compositionDir, canvas }) => {
      const names = (await readdir(compositionDir, { recursive: true }).catch(() => []))
        .map((n) => n.replaceAll('\\', '/'))
        .filter((n) => isPage(n) && !n.includes('node_modules'))
        .sort()
        .slice(0, MAX_FILES)
      const findings = await Promise.all(
        names.map(async (name) => {
          const source = await readFile(join(compositionDir, name), 'utf8')
          const input = buildInput(name, source, canvas)
          return craftRules.flatMap((rule) => rule(input))
        }),
      )
      return findings.flat()
    },
  }
}
