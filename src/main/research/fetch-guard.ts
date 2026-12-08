import { BlockList, isIP } from 'node:net'

/**
 * Pure rules for reading a public page (spec 011): address rules, a private-address block and a redirect
 * loop that runs the whole guard again on every hop. Idea taken from the MCP fetch server's private-address
 * block (ADR 0018, ideas only).
 */

export const MAX_REDIRECTS = 3

const blocked = new BlockList()
for (const [net, bits] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
] as const)
  blocked.addSubnet(net, bits, 'ipv4')
for (const [net, bits] of [
  ['::', 128],
  ['::1', 128],
  ['fc00::', 7],
  ['fe80::', 10],
  ['ff00::', 8],
  ['64:ff9b::', 96],
] as const)
  blocked.addSubnet(net, bits, 'ipv6')

/** `::ffff:7f00:1` and `::ffff:127.0.0.1` are the IPv4 address 127.0.0.1; check that one. */
function unmap(address: string): string {
  const lower = address.toLowerCase()
  const dotted = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(lower)
  if (dotted?.[1]) return dotted[1]
  const hex = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(lower)
  if (hex?.[1] && hex[2]) {
    const n = (parseInt(hex[1], 16) << 16) | parseInt(hex[2], 16)
    return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.')
  }
  return address
}

/** True for loopback, private, link-local, unique-local, carrier-grade NAT, multicast and similar addresses. */
export function isBlockedAddress(address: string): boolean {
  const plain = unmap(address.replace(/^\[|\]$/g, ''))
  const family = isIP(plain)
  if (family === 0) return true
  return blocked.check(plain, family === 4 ? 'ipv4' : 'ipv6')
}

/** Test seam only: lets a test talk to a local server. The app never sets it. */
export type Relax = { anyPort?: boolean; allowPrivate?: boolean }

export type UrlCheck = { ok: true; url: URL } | { ok: false; error: string }

/** Only http(s) on ports 80 and 443, with no credentials. */
export function checkUrl(raw: string, relax?: Relax): UrlCheck {
  let url: URL
  try {
    url = new URL(raw.trim())
  } catch {
    return { ok: false, error: 'That is not a valid web address.' }
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:')
    return { ok: false, error: 'Only http and https addresses can be read.' }
  if (!url.hostname) return { ok: false, error: 'That is not a valid web address.' }
  if (url.username || url.password)
    return { ok: false, error: 'Addresses with a user name or password are not read.' }
  if (!relax?.anyPort && url.port && url.port !== '80' && url.port !== '443')
    return { ok: false, error: 'Only the standard web ports are read.' }
  return { ok: true, url }
}

export type Resolved = { address: string; family: 4 | 6 }
export type Resolver = (host: string) => Promise<{ address: string; family: number }[]>
export type ResolveCheck = ({ ok: true } & Resolved) | { ok: false; error: string }

const PRIVATE = 'That address points to a private or local network, so it is not read.'

/** Looks the host up once and checks every address; the request must connect to the returned one. */
export async function resolveChecked(
  url: URL,
  resolve: Resolver,
  relax?: Relax,
): Promise<ResolveCheck> {
  const host = url.hostname.replace(/^\[|\]$/g, '')
  const literal = isIP(host)
  let found: { address: string; family: number }[]
  if (literal) found = [{ address: host, family: literal }]
  else
    try {
      found = await resolve(host)
    } catch {
      return { ok: false, error: 'That address could not be found.' }
    }
  const first = found[0]
  if (!first) return { ok: false, error: 'That address could not be found.' }
  if (!relax?.allowPrivate && found.some((f) => isBlockedAddress(f.address)))
    return { ok: false, error: PRIVATE }
  return { ok: true, address: first.address, family: isIP(first.address) === 6 ? 6 : 4 }
}

export type Hop<T> =
  | { kind: 'done'; value: T }
  | { kind: 'redirect'; location: string }
  | { kind: 'fail'; error: string }

export type Followed<T> = { ok: true; value: T; finalUrl: string } | { ok: false; error: string }

/** Runs `hop` for the url and for each redirect, up to 3, applying the whole guard before each hop. */
export async function followGuarded<T>(
  start: string,
  io: { resolve: Resolver; hop: (url: URL, at: Resolved) => Promise<Hop<T>>; relax?: Relax },
): Promise<Followed<T>> {
  let next = start
  for (let hops = 0; hops <= MAX_REDIRECTS; hops++) {
    const checked = checkUrl(next, io.relax)
    if (!checked.ok) return checked
    const at = await resolveChecked(checked.url, io.resolve, io.relax)
    if (!at.ok) return at
    const result = await io.hop(checked.url, at)
    if (result.kind === 'done') return { ok: true, value: result.value, finalUrl: checked.url.href }
    if (result.kind === 'fail') return { ok: false, error: result.error }
    try {
      next = new URL(result.location, checked.url).href
    } catch {
      return { ok: false, error: 'The page sent a broken redirect.' }
    }
  }
  return { ok: false, error: 'The page redirected too many times.' }
}
