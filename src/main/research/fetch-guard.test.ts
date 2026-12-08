import { describe, expect, it } from 'vitest'
import { checkUrl, followGuarded, isBlockedAddress, resolveChecked } from './fetch-guard'
import type { Resolver } from './fetch-guard'

describe('checkUrl', () => {
  it('accepts plain http and https addresses', () => {
    expect(checkUrl('https://example.com/a?b=1').ok).toBe(true)
    expect(checkUrl('http://example.com:80/').ok).toBe(true)
    expect(checkUrl('https://example.com:443/').ok).toBe(true)
  })
  it.each([
    'ftp://example.com/',
    'file:///etc/passwd',
    'javascript:alert(1)',
    'https://user:pw@example.com/',
    'https://user@example.com/',
    'https://example.com:8080/',
    'http://example.com:22/',
    'not a url',
    'https://',
  ])('refuses %s', (u) => {
    expect(checkUrl(u).ok).toBe(false)
  })
})

describe('isBlockedAddress', () => {
  it.each([
    '127.0.0.1',
    '127.255.255.254',
    '10.1.2.3',
    '172.16.0.1',
    '172.31.255.255',
    '192.168.1.1',
    '169.254.169.254',
    '100.64.0.1',
    '0.0.0.0',
    '224.0.0.1',
    '255.255.255.255',
    '::1',
    '::',
    'fe80::1',
    'fc00::1',
    'fd12:3456::1',
    'ff02::1',
    '::ffff:127.0.0.1',
    '::ffff:7f00:1',
    '::ffff:10.0.0.1',
    '::ffff:a00:1',
    '64:ff9b::7f00:1',
  ])('blocks %s', (a) => {
    expect(isBlockedAddress(a)).toBe(true)
  })
  it.each([
    '93.184.216.34',
    '8.8.8.8',
    '172.32.0.1',
    '2606:2800:220:1:248:1893:25c8:1946',
    '::ffff:8.8.8.8',
  ])('allows %s', (a) => {
    expect(isBlockedAddress(a)).toBe(false)
  })
  it('blocks text that is not an address', () => {
    expect(isBlockedAddress('localhost')).toBe(true)
  })
})

const dns =
  (table: Record<string, string[]>): Resolver =>
  async (host) => {
    const found = table[host]
    if (!found) throw new Error('ENOTFOUND')
    return found.map((address) => ({ address, family: address.includes(':') ? 6 : 4 }))
  }

describe('resolveChecked', () => {
  const resolve = dns({
    'good.com': ['93.184.216.34'],
    'evil.com': ['127.0.0.1'],
    'mixed.com': ['93.184.216.34', '10.0.0.5'],
  })
  it('returns the address that was checked', async () => {
    expect(await resolveChecked(new URL('https://good.com/'), resolve)).toEqual({
      ok: true,
      address: '93.184.216.34',
      family: 4,
    })
  })
  it('refuses a hostname that points at a private address', async () => {
    expect((await resolveChecked(new URL('https://evil.com/'), resolve)).ok).toBe(false)
  })
  it('refuses when any address is private', async () => {
    expect((await resolveChecked(new URL('https://mixed.com/'), resolve)).ok).toBe(false)
  })
  it('checks an address written in the url without a lookup', async () => {
    expect((await resolveChecked(new URL('http://127.0.0.1/'), resolve)).ok).toBe(false)
    expect((await resolveChecked(new URL('http://[::1]/'), resolve)).ok).toBe(false)
    expect((await resolveChecked(new URL('http://[::ffff:7f00:1]/'), resolve)).ok).toBe(false)
    expect((await resolveChecked(new URL('http://2130706433/'), resolve)).ok).toBe(false)
    expect((await resolveChecked(new URL('http://93.184.216.34/'), resolve)).ok).toBe(true)
  })
  it('reports an unknown host', async () => {
    expect((await resolveChecked(new URL('https://nope.com/'), resolve)).ok).toBe(false)
  })
})

describe('followGuarded', () => {
  const resolve = dns({
    'a.com': ['93.184.216.34'],
    'b.com': ['8.8.8.8'],
    'internal.com': ['10.0.0.1'],
  })
  const hops = (table: Record<string, string>) => {
    const seen: string[] = []
    return {
      seen,
      hop: async (url: URL, address: { address: string }) => {
        seen.push(`${url.href}@${address.address}`)
        const to = table[url.href]
        return to
          ? { kind: 'redirect' as const, location: to }
          : { kind: 'done' as const, value: 'page' }
      },
    }
  }
  it('returns the value and connects to the checked address', async () => {
    const h = hops({})
    const out = await followGuarded('https://a.com/x', { resolve, hop: h.hop })
    expect(out).toEqual({ ok: true, value: 'page', finalUrl: 'https://a.com/x' })
    expect(h.seen).toEqual(['https://a.com/x@93.184.216.34'])
  })
  it('follows relative and absolute redirects, checking every hop', async () => {
    const h = hops({ 'https://a.com/x': '/y', 'https://a.com/y': 'https://b.com/z' })
    const out = await followGuarded('https://a.com/x', { resolve, hop: h.hop })
    expect(out).toEqual({ ok: true, value: 'page', finalUrl: 'https://b.com/z' })
    expect(h.seen).toEqual([
      'https://a.com/x@93.184.216.34',
      'https://a.com/y@93.184.216.34',
      'https://b.com/z@8.8.8.8',
    ])
  })
  it('refuses a redirect to a private address and never connects to it', async () => {
    const h = hops({ 'https://a.com/x': 'http://internal.com/admin' })
    const out = await followGuarded('https://a.com/x', { resolve, hop: h.hop })
    expect(out.ok).toBe(false)
    expect(h.seen).toHaveLength(1)
  })
  it('refuses a redirect to an address written as a private ip or a bad scheme', async () => {
    for (const to of [
      'http://127.0.0.1/',
      'http://[::ffff:127.0.0.1]/',
      'file:///etc/passwd',
      'https://u:p@b.com/',
    ]) {
      const out = await followGuarded('https://a.com/x', {
        resolve,
        hop: hops({ 'https://a.com/x': to }).hop,
      })
      expect(out.ok).toBe(false)
    }
  })
  it('stops after 3 redirects', async () => {
    const h = hops({
      'https://a.com/0': '/1',
      'https://a.com/1': '/2',
      'https://a.com/2': '/3',
      'https://a.com/3': '/4',
    })
    const out = await followGuarded('https://a.com/0', { resolve, hop: h.hop })
    expect(out.ok).toBe(false)
    expect(h.seen).toHaveLength(4)
  })
  it('refuses the first address too', async () => {
    const out = await followGuarded('http://internal.com/', { resolve, hop: hops({}).hop })
    expect(out.ok).toBe(false)
  })
  it('passes a hop error through as a failure', async () => {
    const out = await followGuarded('https://a.com/', {
      resolve,
      hop: async () => ({ kind: 'fail' as const, error: 'Too big' }),
    })
    expect(out).toEqual({ ok: false, error: 'Too big' })
  })
})
