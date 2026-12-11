// Resolves the voice-engine module (spec 038, ADR 0017) and writes src/main/modules/manifests/voice-engine.json.
// Needs network and `uv`. It only reads: PyPI, Hugging Face. Run: node scripts/resolve-voice-engine.mjs
// Wheels only (no sdists). Each platform is resolved with `uv pip compile --python-platform`, then pinned by hash.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { dropDevOnly, parsePylock, pickWheel, toExtra, weightExtras } from './voice-engine-lib.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const manifests = join(root, 'src/main/modules/manifests')
const HF_COMMIT = '5bb1f6ee58e50c3b8d408bc82a6d3740c2db6e18'
const WEIGHTS = [
  've.safetensors',
  't3_cfg.safetensors',
  's3gen.safetensors',
  'tokenizer.json',
  'conds.pt',
]
const CHATTERBOX = '0.1.7'

// chatterbox-tts' own dependencies minus gradio (its web demo), pykakasi (GPL-3.0, Japanese only: owner ruling) and
// the chatterbox wheel itself (installed --no-deps).
const COMMON = `librosa==0.11.0
s3tokenizer
diffusers==0.29.0
resemble-perth>=1.0.0
conformer==0.3.2
spacy-pkuseg
pyloudnorm
omegaconf
setuptools<81
numpy<2.0.0,>=1.24.0
safetensors==0.5.3
`
// Upstream pins (torch 2.6.0, transformers 5.2.0). Untested here: only the Intel stack below was run.
const NEWER = `torch==2.6.0\ntorchaudio==2.6.0\ntransformers==5.2.0\n`
// Intel Mac: no PyTorch after 2.2.2 exists for macOS x86_64. Stack proven in the spike (spec 038 spike log).
const INTEL = `torch==2.2.2\ntorchaudio==2.2.2\ntransformers==4.46.3\ntokenizers<0.21\nnumba==0.60.0\nllvmlite==0.43.0\n`
const TARGETS = {
  'darwin-arm64': { uv: 'aarch64-apple-darwin', reqs: COMMON + NEWER },
  'darwin-x64': { uv: 'x86_64-apple-darwin', reqs: COMMON + INTEL },
  'win32-x64': { uv: 'x86_64-pc-windows-msvc', reqs: COMMON + NEWER },
}

const getJson = async (url) => {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`${url} answered ${r.status}`)
  return r.json()
}

function resolveWheels(key, { uv, reqs }, dir) {
  const inFile = join(dir, `${key}.in`)
  const lockFile = join(dir, `${key}`, 'pylock.toml')
  writeFileSync(inFile, reqs)
  execFileSync(
    'uv',
    [
      'pip',
      'compile',
      inFile,
      '--python-platform',
      uv,
      '--python-version',
      '3.11',
      '--only-binary',
      ':all:',
      '--format',
      'pylock.toml',
      '-o',
      lockFile,
      '-q',
    ],
    { stdio: 'inherit' },
  )
  return dropDevOnly(parsePylock(readFileSync(lockFile, 'utf8'))).map((p) => ({
    name: p.name,
    version: p.version,
    wheel: pickWheel(p.name, p.wheels),
  }))
}

async function chatterboxWheel() {
  const d = await getJson(`https://pypi.org/pypi/chatterbox-tts/${CHATTERBOX}/json`)
  const f = d.urls.find((u) => u.filename.endsWith('-py3-none-any.whl'))
  return { url: f.url, filename: f.filename, size: f.size, sha256: f.digests.sha256 }
}

async function weights() {
  const info = await getJson(
    `https://huggingface.co/api/models/ResembleAI/chatterbox/revision/${HF_COMMIT}?blobs=true`,
  )
  const plain = {}
  for (const s of info.siblings.filter((x) => WEIGHTS.includes(x.rfilename) && !x.lfs)) {
    const bytes = Buffer.from(
      await (
        await fetch(
          `https://huggingface.co/ResembleAI/chatterbox/resolve/${HF_COMMIT}/${s.rfilename}`,
        )
      ).arrayBuffer(),
    )
    plain[s.rfilename] = createHash('sha256').update(bytes).digest('hex')
  }
  return weightExtras(info, HF_COMMIT, WEIGHTS, plain)
}

async function main() {
  const dir = mkdtempSync(join(tmpdir(), 'mw-voice-engine-'))
  for (const k of Object.keys(TARGETS)) execFileSync('mkdir', ['-p', join(dir, k)])
  const python = JSON.parse(readFileSync(join(manifests, 'speech-runtime.json'), 'utf8')).delivery
    .artifacts
  const model = await weights()
  const cb = await chatterboxWheel()
  const artifacts = {}
  const report = {}
  for (const [key, target] of Object.entries(TARGETS)) {
    const pkgs = resolveWheels(key, target, dir)
    const base = { ...python[key] }
    delete base.extras // the speech wheels belong to speech-runtime; only its Python is reused
    artifacts[key] = {
      ...base,
      extras: [...pkgs.map((p) => toExtra(p.wheel)), toExtra(cb), ...model],
    }
    report[key] = pkgs.map((p) => `${p.name}==${p.version}`)
  }
  const total = (a) => a.sizeBytes + a.extras.reduce((s, e) => s + e.sizeBytes, 0)
  const manifest = {
    id: 'voice-engine',
    name: 'Voice engine',
    capability: 'voice',
    purpose:
      'Speaks in a sample or uploaded voice (Chatterbox) as a separate program (ADR 0017). Generation is slow on older computers: about a minute per few seconds of speech on a 2019 Intel Mac',
    version: CHATTERBOX,
    license:
      'MIT (Chatterbox code and weights); PSF-2.0 (Python); MIT, BSD, Apache-2.0, ISC and MPL-2.0 packages; LGPL-2.1-or-later soxr (https://github.com/dofuuz/python-soxr) as a separate downloaded wheel the user can replace',
    source: 'https://github.com/resemble-ai/chatterbox',
    required: false,
    sizeBytes: total(artifacts['darwin-arm64']),
    delivery: { kind: 'download', artifacts },
    health: {
      args: ['-I', '-c', "from chatterbox.tts import ChatterboxTTS; print('voice-engine-ready')"],
      expect: '^voice-engine-ready$',
      timeoutMs: 180000,
    },
    fallback: 'No voiceover in a sample or own voice: use a narration recording or no voiceover',
  }
  writeFileSync(join(manifests, 'voice-engine.json'), JSON.stringify(manifest, null, 2) + '\n')
  writeFileSync(join(dir, 'packages.json'), JSON.stringify(report, null, 2))
  console.log(`wrote voice-engine.json; package list in ${join(dir, 'packages.json')}`)
  for (const [k, a] of Object.entries(artifacts))
    console.log(k, a.extras.length, 'files', total(a), 'bytes')
}
await main()
