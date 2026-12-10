import type { SearchResult } from '@shared/research'
import { notImplemented } from '../../../harness/not-implemented'

/** Web text is untrusted data (ADR 0012). Carried over from `src/main/research/{sanitize,query-guard}.ts`. */

/** Per turn, keyed on `ctx.turnId`, counted under the pack's per-session lock (`lock.ts`). */
export const MAX_SEARCHES_PER_TURN = 3
export const MAX_PAGES_PER_TURN = 3
/** Longest page text the agent gets, cut at a paragraph. */
export const PAGE_MAX = 8000
export const OFF_MESSAGE = 'Research is turned off. Do not search; use what the user told you.'

/** Refuses a query with an email, a file path, a web address or a long number, so private data stays home. */
export const queryGuard = (query: string): { ok: true } | { ok: false; error: string } =>
  notImplemented(`queryGuard(${query.length})`)

/** `<search_results untrusted="true">` numbered lines; nothing inside can close the wrapper. */
export const wrapResults = (results: readonly SearchResult[]): string =>
  notImplemented(`wrapResults(${results.length})`)

/** Text only: no images, tags, invisible characters or angle brackets; at most `max`, cut at a paragraph. */
export const sanitizeMarkdown = (markdown: string, max: number = PAGE_MAX): string =>
  notImplemented(`sanitizeMarkdown(${markdown.length}, ${max})`)

/** `<page_content untrusted="true" url="…">`; nothing inside can close the wrapper. */
export const wrapPage = (url: string, markdown: string): string =>
  notImplemented(`wrapPage(${url}, ${markdown.length})`)
