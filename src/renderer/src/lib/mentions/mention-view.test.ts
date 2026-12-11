import { describe, expect, it } from 'vitest'
import { MAX_MENTIONS_PER_MESSAGE } from '@shared/elements'
import type { Mention } from '@shared/elements'
import { MENTION_RESULTS } from '@shared/assets/library'
import { elementOf } from '../library/fixtures'
import { addMention, createMentionSource, keepMentionsInText, toMention } from './mention-view'

describe('AC-39 the @ source ranks the current library as you type', () => {
  const logo = elementOf('Logo', { kind: 'logo' })
  const logoDark = elementOf('Logo dark', { kind: 'logo' })
  const hero = elementOf('Hero')

  it('search ranks with searchElements and carries the element', async () => {
    const source = createMentionSource(() => [hero, logoDark, logo])
    const items = await source.search('lo')
    expect(items.map((i) => i.label)).toEqual(['Logo', 'Logo dark'])
    expect(items[0]).toMatchObject({ id: logo.id, auxiliaryData: logo })
  })

  it('reads the library on every call, so a new import shows at once', async () => {
    const list = [hero]
    const source = createMentionSource(() => list)
    expect(await source.search('lo')).toEqual([])
    list.push(logo)
    expect((await source.search('lo')).map((i) => i.id)).toEqual([logo.id])
  })

  it('bootstrap gives the newest, at most MENTION_RESULTS', async () => {
    const many = Array.from({ length: 12 }, (_, i) => elementOf(`N${String(i)}`))
    const items = await createMentionSource(() => many).bootstrap()
    expect(items).toHaveLength(MENTION_RESULTS)
    expect(items[0]?.label).toBe('N11')
  })
})

describe('AC-41 picked mentions are kept once and dropped when deleted', () => {
  const m = (i: number): Mention => ({ id: `e${String(i)}`, kind: 'image', name: `E${String(i)}` })

  it('toMention keeps id, kind and name', () => {
    const el = elementOf('Logo dark', { kind: 'logo' })
    expect(toMention(el)).toEqual({ id: el.id, kind: 'logo', name: 'Logo dark' })
  })

  it('the same element once, at most 10 per message', () => {
    expect(addMention([m(1)], m(1))).toEqual([m(1)])
    let list: Mention[] = []
    for (let i = 0; i < 12; i++) list = addMention(list, m(i))
    expect(list).toHaveLength(MAX_MENTIONS_PER_MESSAGE)
  })

  it('drops mentions whose @Name was deleted from the text', () => {
    const logo: Mention = { id: 'a', kind: 'logo', name: 'Logo' }
    const font: Mention = { id: 'b', kind: 'font', name: 'Inter' }
    expect(keepMentionsInText([logo, font], 'use @Logo please')).toEqual([logo])
  })
})
