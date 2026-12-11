import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { MAX_CORE_TOOLS } from '@shared/tools/manifest'
import { SKILL_MAX } from '@shared/tools/platform'
import { fakePack, fakeRunner, fakeTool } from './catalog/fakes'
import {
  DEFAULT_PACK_IDS,
  RegistryError,
  createRegistry,
  loadDefaultPacks,
  validatePacks,
} from './registry'

const video = () =>
  fakePack('video', [fakeTool('video_render_draft', 'video'), fakeTool('video_create', 'video')])
const image = () => fakePack('image-design', [fakeTool('image_write', 'image-design')])

describe('spec 048 registry', () => {
  it('AC-1 indexes valid packs: tools by name (sorted), packs by id, runners', () => {
    const r = createRegistry([
      video(),
      image(),
      fakePack('jobs', [], { runners: [fakeRunner('jobs.x')] }),
    ])
    expect(r.tools().map((t) => t.tool.manifest.name)).toEqual([
      'image_write',
      'video_create',
      'video_render_draft',
    ])
    expect(r.tool('video_create')?.pack.manifest.id).toBe('video')
    expect(r.tool('nope_x')).toBeUndefined()
    expect(r.pack('image-design')?.tools).toHaveLength(1)
    expect(r.runners.map((x) => x.kind)).toEqual(['jobs.x'])
  })

  it('AC-2 rejects duplicate tool names and duplicate pack ids', () => {
    const dupTool = validatePacks([video(), fakePack('logo', [fakeTool('video_create', 'logo')])])
    expect(dupTool.join('\n')).toMatch(/video_create/)
    expect(validatePacks([video(), video()]).join('\n')).toMatch(/video/)
  })

  it('AC-3 a name must start with its pack prefix (first word of the id) and match manifest.pack', () => {
    expect(
      validatePacks([fakePack('image-design', [fakeTool('design_create', 'image-design')])]),
    ).not.toEqual([])
    expect(validatePacks([fakePack('brand-kit', [fakeTool('brand_create', 'brand-kit')])])).toEqual(
      [],
    )
    expect(validatePacks([fakePack('video', [fakeTool('video_create', 'logo')])])).not.toEqual([])
    expect(validatePacks([image()])).toEqual([])
  })

  it('AC-3 rejects two packs with the same prefix (image-design vs image-edit)', () => {
    const problems = validatePacks([
      image(),
      fakePack('image-edit', [fakeTool('image_crop', 'image-edit')]),
    ])
    expect(problems.join('\n')).toMatch(/prefix/i)
  })

  it('AC-4 allows at most MAX_CORE_TOOLS core tools', () => {
    const core = (n: number) =>
      fakePack(
        'studio',
        Array.from({ length: n }, (_, i) => fakeTool(`studio_t${i}`, 'studio', { core: true })),
      )
    expect(validatePacks([core(MAX_CORE_TOOLS)])).toEqual([])
    expect(validatePacks([core(MAX_CORE_TOOLS + 1)]).join('\n')).toMatch(/core/i)
  })

  it('AC-5 rejects an invalid manifest, a non-object input, a too-long name and a bad skill', () => {
    const bad = fakeTool('video_create', 'video')
    const badManifest = { ...bad, manifest: { ...bad.manifest, summary: 'x' } }
    expect(validatePacks([fakePack('video', [badManifest])])).not.toEqual([])
    expect(
      validatePacks([
        fakePack('video', [fakeTool('video_create', 'video', { input: z.string() })]),
      ]),
    ).not.toEqual([])
    const long = `video_${'a'.repeat(50)}`
    expect(validatePacks([fakePack('video', [fakeTool(long, 'video')])])).not.toEqual([])
    expect(validatePacks([fakePack('video', [], { skill: '' })])).not.toEqual([])
    expect(
      validatePacks([fakePack('video', [], { skill: 'x'.repeat(SKILL_MAX + 1) })]),
    ).not.toEqual([])
  })

  it('AC-6 an async tool needs a runner in its pack; runner kinds are unique', () => {
    const asyncTool = fakeTool('video_render_final', 'video', { async: true })
    expect(validatePacks([fakePack('video', [asyncTool])]).join('\n')).toMatch(/runner/i)
    expect(
      validatePacks([fakePack('video', [asyncTool], { runners: [fakeRunner('video.render')] })]),
    ).toEqual([])
    const twice = [
      fakePack('video', [], { runners: [fakeRunner('a.b')] }),
      fakePack('logo', [], { runners: [fakeRunner('a.b')] }),
    ]
    expect(validatePacks(twice).join('\n')).toMatch(/a\.b/)
  })

  it('AC-7 tombstones never collide with live tools and replacements must exist', () => {
    const t = { removedIn: '2.0.0', note: 'gone' }
    expect(validatePacks([video()], [{ ...t, name: 'video_create' }])).not.toEqual([])
    expect(
      validatePacks([video()], [{ ...t, name: 'video_old', replacedBy: 'video_missing' }]),
    ).not.toEqual([])
    expect(
      validatePacks([video()], [{ ...t, name: 'video_old', replacedBy: 'video_create' }]),
    ).toEqual([])
  })

  it('AC-7 deprecated tools point to a live non-deprecated tool; core tools are never deprecated', () => {
    const dep = (replacedBy: string, core = false) =>
      fakePack('video', [
        fakeTool('video_create', 'video'),
        fakeTool('video_old', 'video', { core, deprecated: { replacedBy, note: 'use new' } }),
      ])
    expect(validatePacks([dep('video_create')])).toEqual([])
    expect(validatePacks([dep('video_missing')])).not.toEqual([])
    expect(validatePacks([dep('video_create', true)])).not.toEqual([])
  })

  it('AC-8 reports every problem at once in a RegistryError', () => {
    const packs = [video(), video(), fakePack('logo', [fakeTool('video_x', 'logo')])]
    expect(() => createRegistry(packs)).toThrow(RegistryError)
    try {
      createRegistry(packs)
    } catch (e) {
      expect((e as RegistryError).problems.length).toBeGreaterThanOrEqual(2)
    }
  })

  it('AC-9 the default packs load in DEFAULT_PACK_IDS order and form a valid registry', () => {
    const packs = loadDefaultPacks()
    expect(packs.map((p) => p.manifest.id)).toEqual([...DEFAULT_PACK_IDS])
    expect(validatePacks(packs)).toEqual([])
  })
})
