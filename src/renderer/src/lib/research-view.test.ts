import { describe, expect, it } from 'vitest'
import type { ResearchBlock } from '@shared/research'
import {
  NOTICE_TEXT,
  hostOf,
  researchHeading,
  researchRowLabel,
  researchStatus,
  settingsPrivacyText,
  sourceLabel,
  sourceParts,
  switchView,
} from './research-view'

const search = (over: Partial<ResearchBlock> = {}): ResearchBlock => ({
  type: 'research',
  id: 'r',
  kind: 'search',
  query: 'kinetic type trends',
  state: 'done',
  sources: [],
  ...over,
})

describe('hostOf', () => {
  it('shows the site without www', () => {
    expect(hostOf('https://www.linearity.io/blog/x?y=1')).toBe('linearity.io')
    expect(hostOf('http://wyzowl.com/')).toBe('wyzowl.com')
  })
  it('returns the text when it is not an address', () => {
    expect(hostOf('nope')).toBe('nope')
  })
})

describe('sourceLabel', () => {
  it('shows the title and the site', () => {
    expect(sourceLabel({ title: 'Kinetic type', url: 'https://www.wyzowl.com/k/' })).toBe(
      'Kinetic type · wyzowl.com',
    )
  })
})

describe('researchHeading and researchStatus', () => {
  it('names the search or the page', () => {
    expect(researchHeading(search())).toBe('Searched the web for “kinetic type trends”')
    expect(researchHeading(search({ kind: 'page', url: 'https://a.com/p', title: 'A post' }))).toBe(
      'Read a page: A post',
    )
    expect(researchHeading(search({ kind: 'page', url: 'https://www.a.com/p' }))).toBe(
      'Read a page: a.com',
    )
  })
  it('tells searching, cache, failure and empty results apart', () => {
    expect(researchStatus(search({ state: 'searching' }))).toBe('Searching…')
    expect(researchStatus(search({ fromCache: true }))).toBe('From earlier in this chat')
    expect(researchStatus(search({ state: 'failed', error: 'Too slow' }))).toBe('Too slow')
    expect(researchStatus(search({ state: 'failed' }))).toBe('The search did not finish.')
    expect(researchStatus(search())).toBe('No sources found.')
    expect(researchStatus(search({ sources: [{ title: 'a', url: 'https://a.com/' }] }))).toBe(
      '1 source',
    )
    expect(
      researchStatus(
        search({
          sources: [
            { title: 'a', url: 'https://a.com/' },
            { title: 'b', url: 'https://b.com/' },
          ],
        }),
      ),
    ).toBe('2 sources')
    expect(researchStatus(search({ kind: 'page', state: 'failed', error: 'robots' }))).toBe(
      'robots',
    )
    expect(researchStatus(search({ kind: 'page', state: 'done' }))).toBe('Page read')
  })
})

describe('texts', () => {
  it('the notice says what leaves the machine', () => {
    expect(NOTICE_TEXT).toMatch(/Search text goes out to the web through Claude/)
    expect(NOTICE_TEXT).toMatch(/pages you or the search chose are opened from your computer/i)
    expect(NOTICE_TEXT).toMatch(/files and brand assets never do/i)
  })
  it('the settings text names prompts to Claude and search text', () => {
    expect(settingsPrivacyText(true)).toMatch(/search text/i)
    expect(settingsPrivacyText(false)).toMatch(/nothing is searched/i)
    expect(settingsPrivacyText(true)).toMatch(/prompts/i)
  })
})

describe('switchView', () => {
  it('is on when both switches are on', () => {
    expect(switchView({ app: true, generation: true })).toEqual({ isOn: true, isDisabled: false })
  })
  it('is off, and enabled, when only the generation is off', () => {
    expect(switchView({ app: true, generation: false })).toEqual({ isOn: false, isDisabled: false })
  })
  it('is off and disabled with a hint when the app switch is off', () => {
    expect(switchView({ app: false, generation: true })).toEqual({
      isOn: false,
      isDisabled: true,
      hint: 'Web research is turned off in Settings.',
    })
  })
})

describe('sourceParts', () => {
  it('keeps a real title and the site', () => {
    expect(sourceParts({ title: 'Kinetic type', url: 'https://www.wyzowl.com/k/' })).toEqual({
      title: 'Kinetic type',
      host: 'wyzowl.com',
    })
  })
  it('drops a title that only repeats the site', () => {
    expect(sourceParts({ title: 'github.com', url: 'https://github.com/a/b' })).toEqual({
      title: '',
      host: 'github.com',
    })
  })
})

describe('researchRowLabel', () => {
  const src = { title: 't', url: 'https://a.com/' }
  it('counts the sources on the collapsed row', () => {
    expect(researchRowLabel(search({ sources: [src, src] }))).toBe('Searched the web · 2 sources')
    expect(researchRowLabel(search({ sources: [src] }))).toBe('Searched the web · 1 source')
    expect(researchRowLabel(search({ state: 'searching' }))).toBe('Searching the web…')
  })
})
