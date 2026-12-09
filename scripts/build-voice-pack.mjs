// Builds the voice pack zip (spec 038). The zip is attached to a public release by the owner:
// this script only writes a local file and never uploads anything.
// Reproducible: sorted entries, fixed timestamp and mode, no compression (stored), so the sha256 is stable.
import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream } from 'node:fs'
import { mkdir, readdir, readFile, stat } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'
import yazl from 'yazl'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
// DOS time only (no zone-dependent extra field): local fields 2020-01-01 00:00 give the same bytes everywhere.
const FIXED_TIME = new Date(2020, 0, 1, 0, 0, 0)

export async function buildVoicePack({ srcDir, outFile }) {
  const names = (await readdir(srcDir))
    .filter((n) => n.endsWith('.wav') || n === 'details.md')
    .sort()
  const zip = new yazl.ZipFile()
  for (const name of names)
    zip.addBuffer(await readFile(join(srcDir, name)), name, {
      mtime: FIXED_TIME,
      mode: 0o100644,
      compress: false,
      forceDosTimestamp: true,
    })
  zip.end()
  await mkdir(dirname(outFile), { recursive: true })
  await pipeline(zip.outputStream, createWriteStream(outFile))
  const hash = createHash('sha256')
  await pipeline(createReadStream(outFile), hash)
  return { entries: names, size: (await stat(outFile)).size, sha256: hash.digest('hex') }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const version = process.argv[2] ?? '1.0.0'
  const outFile = join(root, 'dist-packs', `voice-pack-${version}.zip`)
  const r = await buildVoicePack({ srcDir: join(root, 'assets', 'voices'), outFile })
  console.log(`${outFile}\nentries ${r.entries.length}\nsize ${r.size}\nsha256 ${r.sha256}`)
}
