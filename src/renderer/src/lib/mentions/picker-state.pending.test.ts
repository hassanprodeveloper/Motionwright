import { describe, expect, it } from 'vitest'
import { elementOf } from '../library/fixtures'
import { CLOSED, pickerKey, pickerQuery, toMention } from './picker-state'

const logo = elementOf('Logo', { kind: 'logo' })
const logoDark = elementOf('Logo dark', { kind: 'logo' })
const hero = elementOf('Hero')
const all = [hero, logoDark, logo]

const open = (query: string) => pickerQuery(CLOSED, { start: 0, query }, all)

describe('AC-40 the picker filters as you type and follows the keyboard', () => {
  it('opens ranked for the query and closes without a trigger', () => {
    const s = open('lo')
    expect(s.open).toBe(true)
    expect(s.items.map((e) => e.name)).toEqual(['Logo', 'Logo dark'])
    expect(pickerQuery(s, undefined, all)).toEqual(CLOSED)
  })

  it('down and up move the highlight and wrap', () => {
    let s = open('lo')
    s = pickerKey(s, 'ArrowDown').state
    expect(s.active).toBe(1)
    s = pickerKey(s, 'ArrowDown').state
    expect(s.active).toBe(0)
    expect(pickerKey(s, 'ArrowUp').state.active).toBe(1)
  })

  it('typing more resets the highlight to the first row', () => {
    const moved = pickerKey(open('lo'), 'ArrowDown').state
    expect(pickerQuery(moved, { start: 0, query: 'log' }, all).active).toBe(0)
  })

  it('enter picks the highlighted element and closes; the key is handled', () => {
    const r = pickerKey(pickerKey(open('lo'), 'ArrowDown').state, 'Enter')
    expect(r).toEqual({ state: CLOSED, picked: toMention(logoDark), handled: true })
    expect(toMention(logoDark)).toEqual({ id: logoDark.id, kind: 'logo', name: 'Logo dark' })
  })

  it('escape closes; keys while closed or enter with no match are not handled', () => {
    expect(pickerKey(open('lo'), 'Escape')).toEqual({ state: CLOSED, handled: true })
    expect(pickerKey(CLOSED, 'Enter').handled).toBe(false)
    const none = open('zzz')
    expect(none.open).toBe(true)
    expect(pickerKey(none, 'Enter')).toMatchObject({ handled: false, picked: undefined })
  })
})
