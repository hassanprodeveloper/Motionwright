import { chmod, mkdir, mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createChatterbox } from './chatterbox'
import { runCloneContract } from './contract-clone'
import { encodeWav } from './wav'

/**
 * The adapter against a stand-in engine: a shell wrapper that runs Node instead of Python and a script that speaks the
 * same JSON protocol as chatterbox.py. Real process, real stdin and stdout, real kill. Windows has no `sh`.
 */
const STUB = `
const fs = require('node:fs')
const req = JSON.parse(fs.readFileSync(0, 'utf8'))
const out = (e) => process.stdout.write(JSON.stringify(e) + '\\n')
const wav = (n) => { const b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8)
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28)
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); return b }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
;(async () => {
  console.log('stray library output')
  if (req.lines[0].text.includes('CRASH')) { console.error('Boom: it fell over'); process.exit(1) }
  if (req.lines[0].text.includes('FAIL')) { out({ event: 'error', code: 'failed', message: 'out of memory' }); process.exit(1) }
  out({ event: 'loaded' })
  for (const l of req.lines) for (let t = 1; t <= req.takes; t++) {
    const file = req.outDir + '/' + l.id + '_t' + t + '.wav'
    fs.writeFileSync(file, wav(4000))
    out({ event: 'take', lineId: l.id, take: t, file, seconds: 0.5 })
    if (l.text.includes('SLOW')) await sleep(30000)
  }
  out({ event: 'done' })
})()
`

async function setup(opts: { install?: boolean } = {}) {
  const root = await mkdtemp(join(tmpdir(), 'mw-cb-'))
  const script = join(root, 'stub.js')
  const python = join(root, 'python')
  const weightsDir = join(root, 'weights')
  await writeFile(script, STUB)
  await writeFile(python, `#!/bin/sh\nshift\nexec "${process.execPath}" "$@"\n`)
  await chmod(python, 0o755)
  await mkdir(weightsDir)
  const engine = async () => (opts.install === false ? undefined : { python, weightsDir })
  const run = async () => ({ ok: true as const, stdout: 'voice-engine-ready\n' })
  const reference = join(root, 'ref.wav')
  await writeFile(reference, encodeWav(new Float32Array(8000).fill(0.05), 8000))
  const outDir = await mkdtemp(join(root, 'out-'))
  return { port: createChatterbox({ engine, script, run }), reference, outDir }
}
const shared = await setup()
const posix = process.platform === 'win32' ? describe.skip : describe

posix('Chatterbox adapter with a stand-in engine', () => {
  runCloneContract(
    'Chatterbox (stub)',
    () => shared.port,
    async () => shared.reference,
  )
  const lines = [{ id: 'a', text: 'Hello there.' }]

  it('reports engine errors and crashes as EngineFailed with the reason', async () => {
    const { port, reference, outDir } = await setup()
    const base = { reference, outDir, takes: 1, seed: 1 }
    await expect(
      port.speak({ ...base, lines: [{ id: 'a', text: 'FAIL now' }] }),
    ).rejects.toMatchObject({
      code: 'EngineFailed',
      message: 'out of memory',
    })
    await expect(
      port.speak({ ...base, lines: [{ id: 'a', text: 'CRASH now' }] }),
    ).rejects.toMatchObject({
      code: 'EngineFailed',
      message: 'Boom: it fell over',
    })
  })

  it('fails with EngineNotInstalled when the engine is missing', async () => {
    const { port, reference, outDir } = await setup({ install: false })
    await expect(port.speak({ reference, outDir, lines, takes: 1, seed: 1 })).rejects.toMatchObject(
      {
        code: 'EngineNotInstalled',
      },
    )
    expect(await port.status()).toEqual({ installed: false })
  })

  it('reports status healthy when the health command answers', async () => {
    const { port } = await setup()
    expect(await port.status()).toEqual({ installed: true, healthy: true })
  })

  it('kills the engine on cancel and removes the takes it had written', async () => {
    const { port, reference, outDir } = await setup()
    const controller = new AbortController()
    const slow = [{ id: 'a', text: 'SLOW line' }]
    const started = Date.now()
    const outcome = port.speak({
      reference,
      outDir,
      lines: slow,
      takes: 2,
      seed: 1,
      signal: controller.signal,
      onProgress: () => controller.abort(),
    })
    await expect(outcome).rejects.toMatchObject({ code: 'Cancelled' })
    expect(Date.now() - started).toBeLessThan(10_000)
    expect(await readdir(outDir)).toEqual([])
  })

  it('numbers seeds from the request seed plus the take', async () => {
    const { port, reference, outDir } = await setup()
    const r = await port.speak({ reference, outDir, lines, takes: 2, seed: 100 })
    expect(r.lines[0]?.takes.map((t) => t.seed)).toEqual([101, 102])
    expect((await readFile(r.lines[0]?.takes[0]?.file ?? '')).length).toBe(8044)
  })
})
