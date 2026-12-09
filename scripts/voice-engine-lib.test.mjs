import { describe, expect, it } from 'vitest'
import { dropDevOnly, parsePylock, pickWheel, toExtra, weightExtras } from './voice-engine-lib.mjs'

const lock = `
[[packages]]
name = "wrapt"
version = "2.5.2"
wheels = [
    { url = "https://files.pythonhosted.org/packages/f7/d4/x/wrapt-2.5.2-cp311-cp311-macosx_11_0_arm64.whl", upload-time = 2026-10-29T23:04:30Z, size = 105933, hashes = { sha256 = "${'a'.repeat(64)}" } },
    { url = "https://files.pythonhosted.org/packages/77/8b/y/wrapt-2.5.2-py3-none-any.whl", upload-time = 2026-10-29T23:06:38Z, size = 82025, hashes = { sha256 = "${'b'.repeat(64)}" } },
]

[[packages]]
name = "zipp"
version = "4.1.2"
wheels = [{ url = "https://files.pythonhosted.org/packages/b8/z/zipp-4.1.2-py3-none-any.whl", upload-time = 2026-10-21T18:57:03Z, size = 10581, hashes = { sha256 = "${'c'.repeat(64)}" } }]
`

describe('parsePylock', () => {
  it('reads name, version and every wheel with url, size and sha256', () => {
    const pkgs = parsePylock(lock)
    expect(pkgs.map((p) => p.name)).toEqual(['wrapt', 'zipp'])
    expect(pkgs[0].wheels).toHaveLength(2)
    expect(pkgs[0].wheels[0]).toMatchObject({ size: 105933, sha256: 'a'.repeat(64) })
    expect(pkgs[0].wheels[0].filename).toBe('wrapt-2.5.2-cp311-cp311-macosx_11_0_arm64.whl')
  })

  it('fails loudly when a package has no wheel (sdist only)', () => {
    expect(() => parsePylock('[[packages]]\nname = "x"\nversion = "1"\n')).toThrow(/no wheel.*x/i)
  })
})

describe('pickWheel', () => {
  const wheels = parsePylock(lock)[0].wheels
  it('prefers the platform wheel over the pure-Python one', () => {
    expect(pickWheel('wrapt', wheels).filename).toContain('macosx_11_0_arm64')
  })
  it('takes the only wheel', () => {
    expect(pickWheel('zipp', parsePylock(lock)[1].wheels).filename).toBe(
      'zipp-4.1.2-py3-none-any.whl',
    )
  })
  it('prefers an architecture build over universal2', () => {
    const w = (filename) => ({ ...wheels[0], filename })
    const picked = pickWheel('regex', [
      w('regex-1-cp311-cp311-macosx_10_9_universal2.whl'),
      w('regex-1-cp311-cp311-macosx_11_0_arm64.whl'),
    ])
    expect(picked.filename).toContain('arm64')
  })
  it('refuses an ambiguous choice instead of guessing', () => {
    const two = [
      wheels[0],
      { ...wheels[0], filename: 'wrapt-2.5.2-cp311-cp311-macosx_10_9_x86_64.whl' },
    ]
    expect(() => pickWheel('wrapt', two)).toThrow(/ambiguous/i)
  })
})

describe('dropDevOnly', () => {
  it('removes tools only needed to develop (pre-commit chain), nothing else', () => {
    const names = [
      'torch',
      'pre-commit',
      'virtualenv',
      'identify',
      'nodeenv',
      'cfgv',
      'distlib',
      'python-discovery',
    ]
    expect(dropDevOnly(names.map((name) => ({ name })))).toEqual([{ name: 'torch' }])
  })
})

describe('toExtra', () => {
  it('maps a wheel to a manifest entry under wheels/', () => {
    const w = parsePylock(lock)[1].wheels[0]
    expect(toExtra(w)).toEqual({
      url: w.url,
      sha256: 'c'.repeat(64),
      sizeBytes: 10581,
      path: 'wheels/zipp-4.1.2-py3-none-any.whl',
      kind: 'wheel',
    })
  })
})

describe('weightExtras', () => {
  const commit = '1'.repeat(40)
  const info = {
    sha: commit,
    siblings: [
      { rfilename: 've.safetensors', size: 5, lfs: { sha256: 'd'.repeat(64) } },
      { rfilename: 'README.md', size: 1 },
    ],
  }
  it('pins the commit in the URL and records sha256 and size', () => {
    const [e] = weightExtras(info, commit, ['ve.safetensors'])
    expect(e).toEqual({
      url: `https://huggingface.co/ResembleAI/chatterbox/resolve/${commit}/ve.safetensors`,
      sha256: 'd'.repeat(64),
      sizeBytes: 5,
      path: 'weights/ve.safetensors',
      kind: 'file',
    })
  })
  it('takes the hash of a small non-LFS file from the caller', () => {
    const plain = { ...info, siblings: [{ rfilename: 'tokenizer.json', size: 7 }] }
    expect(
      weightExtras(plain, commit, ['tokenizer.json'], { 'tokenizer.json': 'e'.repeat(64) })[0]
        .sha256,
    ).toBe('e'.repeat(64))
    expect(() => weightExtras(plain, commit, ['tokenizer.json'])).toThrow(/sha256/)
  })
  it('rejects a response for a different commit or a missing file', () => {
    expect(() =>
      weightExtras({ ...info, sha: '2'.repeat(40) }, commit, ['ve.safetensors']),
    ).toThrow(/commit/)
    expect(() => weightExtras(info, commit, ['nope.pt'])).toThrow(/nope\.pt/)
  })
})
