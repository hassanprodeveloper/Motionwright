import { describe, expect, it } from 'vitest'
import { PackManifest, SUMMARY_MAX, ToolManifest } from '@shared/tools/manifest'
import { Job } from '@shared/jobs'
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
    expect(packs.map((p) => p.tools.map((t) => t.manifest.name))).toEqual([
      ['video_write', 'video_render_draft', 'video_render_final', 'video_verify'],
      ['image_write', 'image_export', 'image_verify'],
      ['logo_create', 'logo_refine', 'logo_export', 'logo_verify'],
      ['brand_create', 'brand_update', 'brand_get', 'brand_list', 'brand_apply'],
    ])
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
    ).toEqual(['image_export', 'logo_export', 'video_render_draft', 'video_render_final'].sort())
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
      ['image.export', 'still'],
      ['logo.export', 'still'],
    ])
    for (const [kind] of runners) expect(Job.shape.kind.safeParse(kind).success).toBe(true)
  })
  it('runner payloads refuse unknown keys', () => {
    for (const r of packs.flatMap((p) => p.runners ?? []))
      expect(r.payload.safeParse({ extra: 1 }).success).toBe(false)
  })
})

describe('AC-5 pack skills', () => {
  const must: [typeof video, string[]][] = [
    [
      video,
      [
        'data-composition-id',
        'window.__timelines',
        'Hook',
        'words per second',
        'safe area',
        '1080x1920',
        'video_verify',
      ],
    ],
    [
      image,
      [
        '1280x720',
        'bottom-right',
        '168x94',
        'slides/01.html',
        'class="page"',
        'call to action',
        '4.5:1',
      ],
    ],
    [logo, ['16 px', 'viewBox', 'wordmark', 'lettermark', '<text>', 'black on white']],
    [brand, ['ENFORCED', 'primary', 'background', '4.5:1', 'brand_apply', 'heading']],
  ]
  it.each(must.map(([p, words]) => [p.manifest.id, p, words] as const))(
    '%s skill carries its rules',
    (_id, p, words) => {
      expect(p.skill.length).toBeLessThanOrEqual(6000)
      for (const w of words) expect(p.skill).toContain(w)
    },
  )
})
