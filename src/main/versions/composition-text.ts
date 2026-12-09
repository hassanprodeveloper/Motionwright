import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'

const TEXT = /\.(html|css|js|json|svg|txt)$/i
const CAP = 12000

async function walk(dir: string, prefix = ''): Promise<string[]> {
  const entries = await readdir(join(dir, prefix), { withFileTypes: true }).catch(() => [])
  const nested = await Promise.all(
    entries
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((e) =>
        e.isDirectory()
          ? prefix === '' && e.name === 'brand' // the app's own copy of the brand kit
            ? []
            : walk(dir, `${prefix}${e.name}/`)
          : TEXT.test(e.name)
            ? [prefix + e.name]
            : [],
      ),
  )
  return nested.flat()
}

/**
 * The composition's text files as one string, for an agent whose session lost the files it wrote
 * (after a roll back or a rebuilt session). Capped so a big composition cannot eat the context.
 */
export async function compositionText(dir: string, cap = CAP): Promise<string> {
  let out = ''
  for (const path of await walk(dir)) {
    const part = `--- ${path}\n${await readFile(join(dir, path), 'utf8')}\n`
    if (out.length + part.length > cap)
      return `${out}${part.slice(0, Math.max(0, cap - out.length))}\n[cut: the composition is longer than ${cap} characters]`
    out += part
  }
  return out.trimEnd()
}
