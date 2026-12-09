import type { Limit, SafeArea } from './schema'

/** The day the official pages below were read (spec 013). */
export const CHECKED = '2026-12-09'

export const SOURCES = {
  ytShort: 'https://support.google.com/youtube/answer/10059070',
  ytUpload: 'https://support.google.com/youtube/answer/1722171',
  ytLength: 'https://support.google.com/youtube/answer/71673',
  igMedia:
    'https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media',
  igPublishing:
    'https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/content-publishing',
  liDocument: 'https://www.linkedin.com/help/linkedin/answer/97459',
  liImageAds:
    'https://business.linkedin.com/advertise/ads/sponsored-content/single-image-ads/specs',
} as const

/** A limit read on an official page. */
export const documented = (field: string, value: string, source: string): Limit => ({
  field,
  value,
  status: 'documented',
  source,
  checkedAt: CHECKED,
})

/** A conservative value chosen by the app because no official page gives one. Never shown as a platform rule. */
export const appDefault = (field: string, value: string): Limit => ({
  field,
  value,
  status: 'unverified',
  source: null,
  checkedAt: null,
})

/** Keep text and logos inside this on tall video (Shorts, Reels): the app's own buttons and captions cover the rest. */
export const VERTICAL_SAFE: SafeArea = {
  top: 0.12,
  right: 0.06,
  bottom: 0.2,
  left: 0.06,
  status: 'unverified',
}

/** Posts, slides, pages, posters and landscape video: an even margin. */
export const EVEN_SAFE: SafeArea = {
  top: 0.05,
  right: 0.05,
  bottom: 0.05,
  left: 0.05,
  status: 'unverified',
}

export const safeAreaLimit = (text: string): Limit =>
  appDefault('safe area', `${text} (app default: no platform publishes one)`)
