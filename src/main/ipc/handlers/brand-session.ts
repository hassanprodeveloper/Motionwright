import type { IpcHandlers } from '../register'

type SessionChannel = Extract<keyof IpcHandlers, `brandsession:${string}`>

const later = (): Promise<never> =>
  Promise.reject(new Error('Brand kit sessions are not wired yet.'))

/** Placeholder until the session service exists (next commits of spec 012). */
export const brandSessionHandlers = (): Pick<IpcHandlers, SessionChannel> => ({
  'brandsession:create': later,
  'brandsession:list': later,
  'brandsession:draft': later,
  'brandsession:uploadLogo': later,
  'brandsession:submitRaster': later,
  'brandsession:pickCandidate': later,
  'brandsession:edit': later,
  'brandsession:save': later,
  'brandsession:discard': later,
})
