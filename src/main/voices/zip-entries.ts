export type ZipEntry = { name: string; size: number; symlink: boolean }

/**
 * Lists a zip's entries from its central directory, without extracting anything, so a pack can be
 * judged before any file is written. Zip64 and multi-disk archives are refused (a pack is far under 4 GB).
 */
export function listZipEntries(zip: Buffer): ZipEntry[] {
  let eocd = -1
  for (let i = zip.length - 22; i >= Math.max(0, zip.length - 22 - 0xffff); i--)
    if (zip.readUInt32LE(i) === 0x06054b50) {
      eocd = i
      break
    }
  if (eocd < 0) throw new Error('not a zip file')
  const count = zip.readUInt16LE(eocd + 10)
  let at = zip.readUInt32LE(eocd + 16)
  if (count === 0xffff || at === 0xffffffff) throw new Error('unsupported zip format')
  const entries: ZipEntry[] = []
  for (let n = 0; n < count; n++) {
    if (at + 46 > zip.length || zip.readUInt32LE(at) !== 0x02014b50) throw new Error('damaged zip')
    const nameLen = zip.readUInt16LE(at + 28)
    const extraLen = zip.readUInt16LE(at + 30)
    const commentLen = zip.readUInt16LE(at + 32)
    if (at + 46 + nameLen > zip.length) throw new Error('damaged zip')
    const mode = (zip.readUInt32LE(at + 38) >>> 16) & 0xf000
    entries.push({
      name: zip.toString('utf8', at + 46, at + 46 + nameLen),
      size: zip.readUInt32LE(at + 24),
      symlink: mode === 0xa000,
    })
    at += 46 + nameLen + extraLen + commentLen
  }
  return entries
}
