import { describe, expect, it } from 'vitest'
import { fakeCtx } from './fakes'
import { checkPlatformMetadata } from './platform-metadata'
import {
  YT_CHAPTERS_PAGE,
  YT_LIMITS_PAGE,
  checkYoutubeMetadata,
  parseTimestamp,
} from './youtube-rules'

const ch = (...times: string[]) => times.map((time, i) => ({ time, title: `Part ${i + 1}` }))

describe('studio_check_platform_metadata (spec 052)', () => {
  it('AC-12: title must be 1-100 characters and description at most 5000, citing the limits page', () => {
    expect(checkYoutubeMetadata({ title: 'Fine title', description: 'ok' })).toEqual([])
    const [empty] = checkYoutubeMetadata({ title: '   ' })
    expect(empty?.field).toBe('title')
    expect(checkYoutubeMetadata({ title: 'x'.repeat(101) })[0]?.source).toBe(YT_LIMITS_PAGE)
    expect(checkYoutubeMetadata({ description: 'x'.repeat(5001) })[0]?.field).toBe('description')
  })

  it('AC-12: chapters need ≥3, start at 0:00, ascend and last ≥10 s each, citing the chapters page', () => {
    expect(
      checkYoutubeMetadata({ chapters: ch('0:00', '0:30', '1:10'), videoSeconds: 120 }),
    ).toEqual([])
    for (const bad of [
      ch('0:00', '0:30'),
      ch('0:05', '0:30', '1:00'),
      ch('0:00', '1:00', '0:40'),
      ch('0:00', '0:05', '1:00'),
      ch('0:00', 'soon', '1:00'),
    ]) {
      const issues = checkYoutubeMetadata({ chapters: bad })
      expect(issues[0]?.source).toBe(YT_CHAPTERS_PAGE)
    }
    expect(
      checkYoutubeMetadata({ chapters: ch('0:00', '0:30', '1:10'), videoSeconds: 75 }),
    ).toHaveLength(1)
  })

  it('AC-12: parses m:ss and h:mm:ss only', () => {
    expect(parseTimestamp('1:05')).toBe(65)
    expect(parseTimestamp('1:02:03')).toBe(3723)
    expect(parseTimestamp('1:75')).toBeUndefined()
    expect(parseTimestamp('abc')).toBeUndefined()
  })

  it('AC-12: the tool returns ok with each issue and its source, or says the text passes', async () => {
    const ctx = await fakeCtx()
    const bad = await checkPlatformMetadata.run(
      checkPlatformMetadata.input.parse({ title: 'x'.repeat(120) }),
      ctx,
    )
    expect(bad.status).toBe('ok')
    if (bad.status === 'ok') expect(bad.summary).toContain(YT_LIMITS_PAGE)
    const good = await checkPlatformMetadata.run(
      checkPlatformMetadata.input.parse({ title: 'Good' }),
      ctx,
    )
    if (good.status === 'ok') expect(good.summary).toMatch(/pass/i)
    else expect.fail(good.status)
  })
})
