// Pure helpers for third-party notices. No file or process access here, so they test on fixtures.

/** Licence ids we have read and accept to bundle (ADR 0005 point 2: permissive only). */
export const PERMISSIVE = new Set([
  '0BSD',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'BlueOak-1.0.0',
  'CC0-1.0',
  'ISC',
  'MIT',
  'MIT-0',
  'Python-2.0',
  'Zlib',
])

/** Ids that must never be bundled (ADR 0005 points 3 and 4). LGPL is not here: it needs an allowlist entry. */
export const DENY = [/^GPL-/, /^AGPL-/, /^SSPL-/, /^CC-BY-NC-/]

/**
 * The only exceptions. Each says why, so a reviewer can challenge it.
 * `match` is a package name prefix.
 */
export const ALLOW = [
  {
    match: '@img/sharp-libvips-',
    licence: 'LGPL-3.0-or-later',
    why: 'Unmodified libvips shipped as a separate dynamic library next to sharp (via Hyperframes). Legal review item in docs/RELEASE-CHECKLIST.md.',
  },
  {
    match: '@img/sharp-',
    licence: 'LGPL-3.0-or-later',
    why: 'Windows and wasm sharp packages declare Apache-2.0 AND LGPL-3.0-or-later because they carry libvips (separate DLLs on win32-x64). Same review item.',
  },
]

/** Splits an SPDX expression such as "(MIT AND Zlib)" into its ids. */
export function licenceIds(expr) {
  return String(expr ?? '')
    .split(/\s+(?:AND|OR)\s+|[()]/)
    .map((s) => s.trim())
    .filter(Boolean)
}

/** Flattens `pnpm licenses list --json` (grouped by licence) into one row per name and version. */
export function flatten(listing) {
  const rows = []
  for (const [licence, pkgs] of Object.entries(listing)) {
    for (const p of pkgs) {
      p.versions.forEach((version, i) =>
        rows.push({
          name: p.name,
          version,
          license: licence,
          homepage: p.homepage ?? '',
          author: p.author ?? '',
          dir: p.paths?.[i] ?? p.paths?.[0] ?? '',
        }),
      )
    }
  }
  return rows.sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version))
}

/** Returns a list of problems; empty means every package has a known, allowed licence. */
export function checkLicences(rows, allow = ALLOW) {
  const problems = []
  for (const r of rows) {
    const label = `${r.name}@${r.version}`
    const ids = licenceIds(r.license)
    if (ids.length === 0 || r.license === 'Unknown') {
      problems.push(`${label}: no licence`)
      continue
    }
    for (const id of ids) {
      const allowed = allow.some((a) => r.name.startsWith(a.match) && a.licence === id)
      if (allowed) continue
      if (DENY.some((d) => d.test(id))) problems.push(`${label}: denied licence ${id}`)
      else if (!PERMISSIVE.has(id)) problems.push(`${label}: unknown licence ${id}`)
    }
  }
  return problems
}

/** First line that names a copyright holder, or undefined. */
export function copyrightLine(text) {
  return String(text ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => /^(copyright|\(c\)|©)/i.test(l))
}

const cell = (s) => String(s).replace(/\|/g, '\\|').replace(/\s+/g, ' ')

/** Markdown table: name, version, licence, how used. */
export function table(rows) {
  const head = '| Package | Version | Licence | How used |\n| --- | --- | --- | --- |\n'
  return (
    head +
    rows
      .map((r) => `| ${cell(r.name)} | ${r.version} | ${cell(r.license)} | ${cell(r.use)} |`)
      .join('\n') +
    '\n'
  )
}

/** Groups packages that share identical licence text so NOTICE prints each text once. */
export function groupByText(entries) {
  const groups = new Map()
  for (const e of entries) {
    const key = e.text.trim()
    groups.set(key, [...(groups.get(key) ?? []), e])
  }
  return [...groups.entries()].sort((a, b) => b[1].length - a[1].length)
}

/** NOTICE section: for each distinct licence text, the packages (with copyright lines) it covers. */
export function noticeSection(entries) {
  const out = []
  for (const [text, list] of groupByText(entries)) {
    out.push('-'.repeat(78))
    for (const e of list)
      out.push(`${e.name} ${e.version} (${e.license})${e.copyright ? `\n    ${e.copyright}` : ''}`)
    out.push('', text, '')
  }
  return out.join('\n')
}
