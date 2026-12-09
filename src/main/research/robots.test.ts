import { describe, expect, it } from 'vitest'
import { createRobots } from './robots'
import type { RobotsFetch } from './robots'

const make = (responses: Record<string, Awaited<ReturnType<RobotsFetch>>>) => {
  const calls: string[] = []
  const robots = createRobots({
    userAgent: 'Motionwright',
    fetchRobots: async (url) => {
      calls.push(url)
      return responses[url] ?? { status: 404, body: '' }
    },
  })
  return { robots, calls }
}

describe('robots', () => {
  it('allows a path the rules allow', async () => {
    const { robots } = make({
      'https://a.com/robots.txt': { status: 200, body: 'User-agent: *\nDisallow: /private' },
    })
    expect(await robots.check(new URL('https://a.com/public/x'))).toEqual({ ok: true })
  })
  it('refuses a disallowed path and explains it', async () => {
    const { robots } = make({
      'https://a.com/robots.txt': { status: 200, body: 'User-agent: *\nDisallow: /private' },
    })
    const out = await robots.check(new URL('https://a.com/private/x'))
    expect(out.ok).toBe(false)
  })
  it('a rule for our own agent wins over the star rule', async () => {
    const { robots } = make({
      'https://a.com/robots.txt': {
        status: 200,
        body: 'User-agent: *\nDisallow: /\n\nUser-agent: Motionwright\nAllow: /',
      },
    })
    expect(await robots.check(new URL('https://a.com/x'))).toEqual({ ok: true })
  })
  it('Allow beats a shorter Disallow and wildcards work', async () => {
    const { robots } = make({
      'https://a.com/robots.txt': {
        status: 200,
        body: 'User-agent: *\nDisallow: /docs/\nAllow: /docs/public/\nDisallow: /*.pdf$',
      },
    })
    expect((await robots.check(new URL('https://a.com/docs/public/a'))).ok).toBe(true)
    expect((await robots.check(new URL('https://a.com/docs/a'))).ok).toBe(false)
    expect((await robots.check(new URL('https://a.com/a.pdf'))).ok).toBe(false)
  })
  it('a missing robots.txt means allowed', async () => {
    const { robots } = make({ 'https://a.com/robots.txt': { status: 404, body: 'Not found' } })
    expect(await robots.check(new URL('https://a.com/x'))).toEqual({ ok: true })
  })
  it('a server error or a failed request means refused', async () => {
    const e500 = make({ 'https://a.com/robots.txt': { status: 503, body: '' } })
    expect((await e500.robots.check(new URL('https://a.com/x'))).ok).toBe(false)
    const failed = make({ 'https://a.com/robots.txt': { error: 'timeout' } })
    expect((await failed.robots.check(new URL('https://a.com/x'))).ok).toBe(false)
  })
  it('reads each host once', async () => {
    const { robots, calls } = make({})
    await robots.check(new URL('https://a.com/x'))
    await robots.check(new URL('https://a.com/y'))
    await robots.check(new URL('https://b.com/y'))
    expect(calls).toEqual(['https://a.com/robots.txt', 'https://b.com/robots.txt'])
  })
})
