import { describe, expect, it } from 'vitest'
import type { AttachmentRef } from '@shared/attachments'
import type { Element } from '@shared/elements'
import { SID } from '../assets/test-kit'
import { ElementNotFound } from './resolve'
import { createTurnInputResolver } from './turn-input'

const logo: Element = {
  id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  kind: 'logo',
  name: 'Logo dark',
  file: 'library/logo/eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee/l.svg',
  source: 'upload',
  tags: [],
  createdAt: '2026-12-11T10:00:00.000Z',
}
const ref: AttachmentRef = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  name: 'shot.png',
  mime: 'image/png',
  bytes: 33,
  width: 4,
  height: 3,
  sha256: 'a'.repeat(64),
  file: 'attachments/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.png',
  source: 'paste',
}

function resolver(missing = false) {
  const asked: string[][] = []
  const resolve = createTurnInputResolver({
    attachments: {
      resolve: async (_sid, ids) => {
        asked.push([...ids])
        return ids.map(() => ref)
      },
      modelImages: async (_sid, refs) =>
        refs.map(() => ({ mime: 'image/png' as const, base64: 'AAA' })),
    },
    elements: {
      resolveMentions: async () => {
        if (missing)
          throw new ElementNotFound('The element @Logo dark is no longer in the library.')
        return [{ element: logo, path: '/abs/l.svg' }]
      },
    },
  })
  return { resolve, asked }
}

describe('AC-48 a turn gets image attachments and @-mention references', () => {
  it('plain text comes back unchanged with no images', async () => {
    expect(await resolver().resolve(SID, { text: 'hi' })).toEqual({ text: 'hi', images: [] })
  })

  it('image ids become model images; mentions become a references block without paths', async () => {
    const { resolve, asked } = resolver()
    const out = await resolve(SID, {
      text: 'use @Logo dark',
      imageIds: [ref.id],
      mentions: [{ id: logo.id, kind: 'logo', name: 'Logo dark' }],
    })
    expect(asked).toEqual([[ref.id]])
    expect(out.images).toEqual([{ mime: 'image/png', base64: 'AAA' }])
    expect(out.text).toBe(
      `use @Logo dark\n\n<references>\n- @Logo dark: logo element ${logo.id}\n</references>`,
    )
    expect(out.text).not.toContain('/abs/')
  })

  it('a gone element stops the turn with its plain message', async () => {
    const { resolve } = resolver(true)
    await expect(
      resolve(SID, { text: 'x', mentions: [{ id: logo.id, kind: 'logo', name: 'Logo dark' }] }),
    ).rejects.toThrow('The element @Logo dark is no longer in the library.')
  })
})
