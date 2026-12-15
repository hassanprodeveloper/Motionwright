import { describe, expect, it } from 'vitest'
import { PackManifest, SUMMARY_MAX, ToolManifest } from '@shared/tools/manifest'
import { Job } from '@shared/jobs'
import { EXPECTED_TOOLS } from '../tools/eval/expected-tools'
import { pack as video } from '../tools/packs/video'
import { pack as image } from '../tools/packs/image-design'
import { pack as logo } from '../tools/packs/logo'
import { pack as brand } from '../tools/packs/brand-kit'

const packs = [video, image, logo, brand]
const prefix = (id: string): string => `${id.split('-')[0]}_`
const module = (id: string) => ({ kind: 'module', id })

describe('AC-1 creative packs have valid manifests', () => {
  it.each(packs.map((p) => [p.manifest.id, p] as const))(
    '%s pack and tool manifests parse',
    (_id, p) => {
      expect(PackManifest.parse(p.manifest)).toMatchObject({ tier: 'free', version: '1.0.0' })
      for (const t of p.tools) {
        const m = ToolManifest.parse(t.manifest)
        expect(m).toMatchObject({
          version: '1.0.0',
          core: false,
          pack: p.manifest.id,
          risk: 'local',
        })
        expect(m.summary.length).toBeLessThanOrEqual(SUMMARY_MAX)
        expect(m.label.length).toBeGreaterThanOrEqual(3)
      }
    },
  )
})

describe('AC-2 tool names', () => {
  it('use the pack prefix (pack id up to its first hyphen) and are unique', () => {
    const names = packs.flatMap((p) => p.tools.map((t) => t.manifest.name))
    for (const p of packs)
      for (const t of p.tools) expect(t.manifest.name.startsWith(prefix(p.manifest.id))).toBe(true)
    expect(new Set(names).size).toBe(names.length)
  })
  it('are the agreed names (W2 search eval list plus logo_verify)', () => {
    for (const p of packs) {
      const id = p.manifest.id as keyof typeof EXPECTED_TOOLS
      expect(p.tools.map((t) => t.manifest.name)).toEqual([...EXPECTED_TOOLS[id]])
    }
  })
})

describe('AC-3 async and requirements', () => {
  const all = packs.flatMap((p) => p.tools.map((t) => t.manifest))
  const byName = (n: string) => all.find((m) => m.name === n)!
  it('marks exactly the enqueuing tools async', () => {
    expect(
      all
        .filter((m) => m.async)
        .map((m) => m.name)
        .sort(),
    ).toEqual(
      [
        'image_export',
        'logo_export',
        'video_batch',
        'video_join',
        'video_transcribe',
        'video_broll',
        'video_render_draft',
        'video_render_final',
      ].sort(),
    )
  })
  it('packs require nothing themselves, so availability is decided per tool', () => {
    for (const p of packs) expect(p.manifest.requires).toEqual([])
  })
  it('declares the modules each tool needs', () => {
    const render = ['hyperframes', 'browser', 'ffmpeg', 'ffprobe'].map(module)
    expect(byName('video_render_draft').requires).toEqual(render)
    expect(byName('video_render_final').requires).toEqual(render)
    expect(byName('video_write').requires).toEqual([])
    expect(byName('video_verify').requires).toEqual(
      ['ffmpeg', 'browser', 'hyperframes'].map(module),
    )
    expect(byName('image_export').requires).toEqual([module('browser'), module('ffmpeg')])
    for (const n of ['image_verify', 'logo_export', 'logo_verify'])
      expect(byName(n).requires).toEqual([module('browser')])
    for (const n of ['image_write', 'logo_create', 'logo_refine', 'brand_create', 'brand_apply'])
      expect(byName(n).requires).toEqual([])
  })
})

describe('AC-4 job runners', () => {
  it('has one runner per async kind on the right lane', () => {
    const runners = packs.flatMap((p) => p.runners ?? []).map((r) => [r.kind, r.lane])
    expect(runners).toEqual([
      ['video.render', 'render'],
      ['video.join', 'render'],
      ['video.broll', 'render'],
      ['video.transcribe', 'render'],
      ['video.batch', 'render'],
      ['image.export', 'still'],
      ['logo.export', 'still'],
    ])
    for (const [kind] of runners) expect(Job.shape.kind.safeParse(kind).success).toBe(true)
  })
  it('runner payloads accept a valid payload and refuse it with one extra key', () => {
    const id = '6f2feee9-84db-43e0-a597-1c2f42e5b0b8'
    const valid: Record<string, object> = {
      'video.render': {
        sessionId: id,
        name: 'a',
        title: 'T',
        stage: 'draft',
        target: 'youtube-short',
      },
      'video.join': {
        sessionId: id,
        name: 'a',
        title: 'T',
        segments: 3,
        stage: 'final',
        target: 'youtube-video',
      },
      'video.broll': {
        sessionId: id,
        title: 'T',
        source: { id: 'talk', kind: 'video' },
        overlay: { outputId: id, versionId: 'v1' },
        placements: [{ start: 1, end: 3, mode: 'cutaway' }],
      },
      'video.transcribe': { sessionId: id, title: 'T', source: { id: 'talk', kind: 'video' } },
      'video.batch': {
        sessionId: id,
        name: 'a',
        title: 'T',
        rows: [{ city: 'Oslo' }],
        stage: 'draft',
        target: 'youtube-short',
      },
      'image.export': {
        sessionId: id,
        name: 'a',
        title: 'T',
        target: 'poster',
        canvas: { width: 1080, height: 1620 },
        format: 'png',
      },
      'logo.export': {
        sessionId: id,
        outputId: id,
        versionId: 'v1',
        sizes: [64],
        background: 'transparent',
      },
    }
    for (const r of packs.flatMap((p) => p.runners ?? [])) {
      expect(r.payload.safeParse(valid[r.kind]).success).toBe(true)
      expect(r.payload.safeParse({ ...valid[r.kind], extra: 1 }).success).toBe(false)
    }
  })
})
