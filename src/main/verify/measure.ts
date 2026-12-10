import type { Size } from '@shared/design-targets'
import type { Layout } from '@shared/verify'
import { notImplemented } from '../harness/not-implemented'
import type { CreativeHost } from './host'

/**
 * Layout measurement in Chrome headless (`--dump-dom`): a copy of the page gets MEASURE_SCRIPT, which walks
 * the DOM and writes a JSON Layout into `<script type="application/json" id="mw-layout">`. Offline: the copy's
 * CSP allows only that inline script and local files. Pages (linkedin-document sections, carousel slides) are measured
 * with `page` set.
 */
export const MEASURE_SCRIPT_ID = 'mw-layout'

/** The inline script injected into the page copy. Text is cut to 200 chars; at most 1000 boxes. */
export const measureScript: () => string = () => notImplemented('measureScript')

/** Reads the Layout back out of the dumped DOM; throws a readable error when it is missing or invalid. */
export const parseMeasuredDom: (dom: string) => Layout = () => notImplemented('parseMeasuredDom')

export type MeasureRequest = {
  browser: string
  pages: string[]
  canvas: Size
  workRoot: string
  signal: AbortSignal
}

/** Measures every page (one browser run each) and merges them into one Layout with page indexes. */
export const measureLayout: (host: CreativeHost, req: MeasureRequest) => Promise<Layout> = () =>
  notImplemented('measureLayout')
