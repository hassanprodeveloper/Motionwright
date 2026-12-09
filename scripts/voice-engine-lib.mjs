// Pure helpers for scripts/resolve-voice-engine.mjs (spec 038, voice-engine module). No network, no disk.

const DEV_ONLY = new Set([
  'pre-commit', // s3tokenizer lists it as a dependency; it is a git hook tool, not needed to speak
  'virtualenv',
  'identify',
  'nodeenv',
  'cfgv',
  'distlib',
  'python-discovery',
])

/** Reads uv's `--format pylock.toml` output. Every package must carry at least one wheel (wheels only, no sdists). */
export function parsePylock(text) {
  return text
    .split(/^\[\[packages\]\]\s*$/m)
    .slice(1)
    .map((block) => {
      const name = /^name = "([^"]+)"/m.exec(block)?.[1]
      const version = /^version = "([^"]+)"/m.exec(block)?.[1]
      const wheels = [
        ...block.matchAll(
          /\{ url = "([^"]+\/([^"/]+\.whl))"[^}]*?size = (\d+), hashes = \{ sha256 = "([a-f0-9]{64})" \} \}/g,
        ),
      ].map((m) => ({ url: m[1], filename: m[2], size: Number(m[3]), sha256: m[4] }))
      if (!name || !version) throw new Error('Unreadable package block in the lock file')
      if (wheels.length === 0) throw new Error(`No wheel for ${name} ${version} (source-only)`)
      return { name, version, wheels }
    })
}

export const dropDevOnly = (packages) => packages.filter((p) => !DEV_ONLY.has(p.name))

const tags = (filename) =>
  filename
    .replace(/\.whl$/, '')
    .split('-')
    .slice(-3)

/** One wheel per package: the platform build beats the pure-Python one, cp311 beats abi3, and an
 * architecture build beats universal2. Never guesses between equals. */
export function pickWheel(name, wheels) {
  const rank = (w) => {
    const [py, abi, plat] = tags(w.filename)
    const platRank = plat === 'any' ? 0 : plat.includes('universal2') ? 2 : 4
    return platRank + (abi === 'abi3' || py === 'py3' ? 0 : 1)
  }
  const best = Math.max(...wheels.map(rank))
  const top = wheels.filter((w) => rank(w) === best)
  if (top.length !== 1)
    throw new Error(`Ambiguous wheels for ${name}: ${top.map((w) => w.filename).join(', ')}`)
  return top[0]
}

export const toExtra = (w) => ({
  url: w.url,
  sha256: w.sha256,
  sizeBytes: w.size,
  path: `wheels/${w.filename}`,
  kind: 'wheel',
})

/** Model files from a Hugging Face model response, pinned to one commit. `plainHashes` covers files not stored in LFS. */
export function weightExtras(info, commit, names, plainHashes = {}) {
  if (info.sha !== commit)
    throw new Error(`Hugging Face answered for commit ${info.sha}, not ${commit}`)
  return names.map((name) => {
    const s = info.siblings.find((x) => x.rfilename === name)
    if (!s) throw new Error(`${name} is not in the repository at ${commit}`)
    const sha256 = s.lfs?.sha256 ?? plainHashes[name]
    if (!sha256) throw new Error(`No sha256 for ${name}`)
    return {
      url: `https://huggingface.co/ResembleAI/chatterbox/resolve/${commit}/${name}`,
      sha256,
      sizeBytes: s.size,
      path: `weights/${name}`,
      kind: 'file',
    }
  })
}
