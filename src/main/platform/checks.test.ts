import { describe, expect, it } from 'vitest'
import { checkChapters, checkDescription, checkTitle, parseTimestamp } from './checks'

const ch = (...t: string[]) => t.map((time, i) => ({ time, title: `C${i}` }))

describe('checkTitle', () => {
  it('accepts 100 characters and flags 101', () => {
    expect(checkTitle('a'.repeat(100))).toEqual([])
    const [i] = checkTitle('a'.repeat(101))
    expect(i).toMatchObject({ field: 'title', severity: 'error' })
    expect(i?.message).toContain('101')
    expect(i?.source).toBe('https://support.google.com/youtube/answer/57407')
  })
  it('flags an empty title', () => {
    expect(checkTitle('   ')[0]?.message).toMatch(/empty/i)
  })
})

describe('checkDescription', () => {
  it('flags over 5,000 characters only', () => {
    expect(checkDescription('a'.repeat(5000))).toEqual([])
    expect(checkDescription('a'.repeat(5001))[0]?.field).toBe('description')
  })
})

describe('parseTimestamp', () => {
  it('reads m:ss and h:mm:ss, rejects junk', () => {
    expect(parseTimestamp('00:00')).toBe(0)
    expect(parseTimestamp('1:05')).toBe(65)
    expect(parseTimestamp('1:01:05')).toBe(3665)
    expect(parseTimestamp('soon')).toBeUndefined()
    expect(parseTimestamp('1:75')).toBeUndefined()
  })
})

describe('checkChapters', () => {
  it('passes a valid list', () => {
    expect(checkChapters(ch('00:00', '00:30', '01:10'), 120)).toEqual([])
  })
  it('flags a first chapter that is not 00:00', () => {
    expect(checkChapters(ch('00:05', '00:30', '01:10'))[0]?.message).toContain('00:00')
  })
  it('flags fewer than three', () => {
    expect(checkChapters(ch('00:00', '00:30'))[0]?.message).toMatch(/three/)
  })
  it('flags non-ascending timestamps', () => {
    expect(checkChapters(ch('00:00', '01:00', '00:40'))[0]?.message).toMatch(/ascending/)
  })
  it('flags a chapter shorter than 10 seconds, including the last one', () => {
    expect(checkChapters(ch('00:00', '00:05', '01:00'))[0]?.message).toMatch(/10 seconds/)
    expect(checkChapters(ch('00:00', '00:30', '01:55'), 120)[0]?.message).toMatch(/10 seconds/)
  })
  it('flags an unreadable timestamp', () => {
    expect(checkChapters(ch('00:00', 'abc', '01:00'))[0]?.message).toMatch(/abc/)
  })
  it('sources every issue to the chapters page', () => {
    for (const i of checkChapters(ch('00:05')))
      expect(i.source).toBe('https://support.google.com/youtube/answer/9884579')
  })
})
