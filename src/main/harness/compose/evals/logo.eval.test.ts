import { describe, expect, it } from 'vitest'
import type { FakeStep } from '../../../engine/fake'
import { buildKit, finishJobs, load, run } from './eval-kit'

const svg = (fill: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><circle cx="256" cy="256" r="200" fill="${fill}"/></svg>`

describe('eval: logo (spec 046)', () => {
  it('create concepts, refine one, export PNG sizes, and the session resumes', async () => {
    let outputId = ''
    const script = (_t: unknown, i: number): FakeStep[] => {
      if (i === 0)
        return [
          load('logo_create', 'logo_refine', 'logo_export'),
          run('logo_create', {
            name: 'acme',
            brandName: 'Acme',
            concepts: [
              { title: 'Dot', svg: svg('#c2410c') },
              { title: 'Ring', svg: svg('#0b0b0f') },
            ],
          }),
          { stream: 'Which concept?' },
        ]
      if (i === 1)
        return [
          run('logo_refine', {
            name: 'acme',
            title: 'Acme logo',
            svg: svg('#c2410c'),
            basedOn: 1,
            outputId,
          }),
          run('logo_export', { outputId, sizes: [64, 256] }),
          { stream: 'Exporting.' },
        ]
      return [{ stream: 'Logo exported.' }]
    }
    const kit = await buildKit(script)
    const id = await kit.create('Design a logo for Acme')
    await kit.harness.runner.idle(id)
    const [concepts] = await kit.harness.outputs.list(id)
    expect(concepts).toMatchObject({ kind: 'logo', title: 'Acme logo concepts' })
    outputId = concepts!.id

    await kit.send(id, 'Go with the first')
    await finishJobs(kit, id, 3)

    const [logo] = await kit.harness.outputs.list(id)
    expect(logo?.versions.length).toBeGreaterThanOrEqual(3)
    const exported = logo?.versions.at(-1)?.files.map((f) => f.split('/').at(-1))
    expect(exported).toEqual(expect.arrayContaining(['logo.svg']))
    const [job] = await kit.harness.queue.list({ sessionId: id })
    expect(job).toMatchObject({ kind: 'logo.export', status: 'done' })
    expect(kit.fake.turns[2]?.prompt).toContain('<background-result>')
  })
})
