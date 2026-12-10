import { notImplemented } from '../../../harness/not-implemented'

/**
 * The copy of a page the browser opens (ported from `src/main/still/page-copy.ts`): `<base>` to the source
 * folder, the offline CSP and optional head HTML (`@page` size for PDF). Any src/href/url()/@import that
 * resolves outside the work folder is refused with a fix; remote URLs are left to the CSP.
 */
export type PageCopy = { ok: true; file: string } | { ok: false; error: string }

export const writePageCopy: (input: {
  source: string
  workRoot: string
  tmpDir: string
  name: string
  headExtra?: string
}) => Promise<PageCopy> = () => notImplemented('writePageCopy')
