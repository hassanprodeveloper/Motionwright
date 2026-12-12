import { readFileSync, readdirSync } from 'node:fs'
import { parse } from 'yaml'
import { describe, expect, it } from 'vitest'

// Spec 018 limit, relaxed by the owner (2026-12-11): packaging and releasing happen only in the
// manually dispatched package.yml. Scripts, package.json and check.yml still run none of it.
// pages.yml (added for the marketing site) is also manual and only publishes site/ to Pages.
const FORBIDDEN =
  /\b(electron-builder|electron-forge|electron-packager|asar\s+pack|codesign|notarytool|signtool|gh\s+release|npm\s+publish|pnpm\s+publish|git\s+tag)\b/
const FORBIDDEN_TRIGGERS = [
  'push',
  'pull_request',
  'pull_request_target',
  'schedule',
  'release',
  'workflow_run',
]

const workflowDir = '.github/workflows'
const workflows = readdirSync(workflowDir)
  .filter((f) => f.endsWith('.yml'))
  .map((f) => ({ file: f, text: readFileSync(`${workflowDir}/${f}`, 'utf8') }))
  .map((w) => ({ ...w, doc: parse(w.text) }))

const runLines = (job) => (job.steps ?? []).map((s) => s.run).filter(Boolean)

describe('no packaging, signing or publishing anywhere', () => {
  it('package.json scripts run none of the forbidden commands', () => {
    const scripts = JSON.parse(readFileSync('package.json', 'utf8')).scripts
    for (const [name, cmd] of Object.entries(scripts)) expect(cmd, name).not.toMatch(FORBIDDEN)
  })

  it('our scripts (not tests) contain none of them', () => {
    const files = readdirSync('scripts').filter(
      (f) => f.endsWith('.mjs') && !f.endsWith('.test.mjs'),
    )
    expect(files.length).toBeGreaterThan(3)
    for (const f of files) expect(readFileSync(`scripts/${f}`, 'utf8'), f).not.toMatch(FORBIDDEN)
  })

  it('the guard itself catches a packaging command', () => {
    expect('pnpm exec electron-builder --dir').toMatch(FORBIDDEN)
    expect('gh release create v1').toMatch(FORBIDDEN)
    expect('codesign --sign x app').toMatch(FORBIDDEN)
    expect('pnpm build').not.toMatch(FORBIDDEN)
  })

  it('has the three workflow files', () => {
    expect(workflows.map((w) => w.file).sort()).toEqual(['check.yml', 'package.yml', 'pages.yml'])
  })

  describe.each(workflows)('workflow $file', ({ file, text, doc }) => {
    it('is manual only', () => {
      expect(Object.keys(doc.on)).toEqual(['workflow_dispatch'])
      for (const t of FORBIDDEN_TRIGGERS) expect(doc.on[t]).toBeUndefined()
    })
    it('has a read-only default token and only the named macOS signing secrets', () => {
      expect(doc.permissions).toEqual({ contents: 'read' })
      const secrets = new Set([...text.matchAll(/secrets\.(\w+)/g)].map((m) => m[1]))
      const allowed =
        file === 'package.yml'
          ? [
              'MAC_CSC_LINK',
              'MAC_CSC_KEY_PASSWORD',
              'APPLE_API_KEY_P8',
              'APPLE_API_KEY_ID',
              'APPLE_API_ISSUER',
            ]
          : []
      for (const name of secrets) expect(allowed, name).toContain(name)
      expect(text).not.toMatch(/WIN_CSC/)
    })
    it('pins every action to an exact version', () => {
      const uses = [...text.matchAll(/uses:\s*(\S+)/g)].map((m) => m[1])
      expect(uses.length).toBeGreaterThan(2)
      for (const u of uses) expect(u, u).toMatch(/@v\d+\.\d+\.\d+$/)
    })
  })

  it('check.yml runs no packaging command and releases nothing', () => {
    const { text, doc } = workflows.find((w) => w.file === 'check.yml')
    expect(text).not.toMatch(/gh\s+release|GH_TOKEN|GITHUB_TOKEN|github\.token/)
    for (const job of Object.values(doc.jobs))
      for (const line of runLines(job)) expect(line).not.toMatch(FORBIDDEN)
  })

  it('package.yml: electron-builder says --publish never; only the opt-in release job can write', () => {
    const jobs = workflows.find((w) => w.file === 'package.yml').doc.jobs
    for (const line of runLines(jobs.package).filter((l) => /electron-builder/.test(l)))
      expect(line).toContain('--publish never')
    expect(jobs.package.permissions).toBeUndefined()
    expect(jobs.release.if).toBe('${{ inputs.release }}')
    expect(jobs.release.permissions).toEqual({ contents: 'write' })
    expect(Object.keys(jobs).sort()).toEqual(['package', 'release'])
  })

  it('pages.yml only deploys site/ to Pages, with no packaging command', () => {
    const { text, doc } = workflows.find((w) => w.file === 'pages.yml')
    expect(Object.keys(doc.jobs)).toEqual(['deploy'])
    const job = doc.jobs.deploy
    expect(job.permissions).toEqual({ contents: 'read', pages: 'write', 'id-token': 'write' })
    expect(runLines(job)).toEqual([])
    expect(text).not.toMatch(FORBIDDEN)
    const upload = job.steps.find((s) => s.uses?.startsWith('actions/upload-pages-artifact@'))
    expect(upload.with.path).toBe('site')
  })

  it('release/ and out/ are ignored and hold nothing in git', () => {
    const ignore = readFileSync('.gitignore', 'utf8').split('\n')
    expect(ignore).toContain('release')
    expect(ignore).toContain('out')
  })
})
