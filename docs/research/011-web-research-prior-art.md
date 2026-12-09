# 011 Web research: prior art (official repos only)

Checked 2026-12-09 via github.com pages and api.github.com/repos/<repo> (fields `license.spdx_id`, `pushed_at`, `stargazers_count`). Spec read: `specs/features/011-web-research.md` (one-shot `claude -p` with only WebSearch, hand-written sanitize/query-guard/store; page fetch out of scope).

## Candidates

| Repo | SPDX | Lang | Last push | Stars | Key / paid | Copyleft risk | Fit |
|---|---|---|---|---|---|---|---|
| https://github.com/mozilla/readability (`@mozilla/readability`) | Apache-2.0 | JS | 2026-08-04 | 11.6k | none | none | Adapt: article extraction for the later page-fetch upgrade. Needs a DOM (jsdom) in Node. |
| https://github.com/kepano/defuddle | MIT | TS | 2026-11-21 | 10.3k | none | none | Adapt: extraction plus Markdown output (`markdown: true`); core bundle has no deps; needs linkedom/JSDOM/happy-dom in Node (README). |
| https://github.com/jsdom/jsdom | MIT (LICENSE.txt first line "MIT License"; API says NOASSERTION) | JS | 2026-11-26 | 21.8k | none | none | Dependency only if Readability is used. Heavy. |
| https://github.com/mixmark-io/turndown | MIT | JS | 2026-12-06 | 11.5k | none | none | HTML to Markdown, only if Readability is used (Defuddle already outputs Markdown). |
| https://github.com/modelcontextprotocol/servers (`src/fetch`) | NOASSERTION in API; README: Apache-2.0 new code, MIT existing; fetch README: "licensed under the MIT License" | Python (`uvx mcp-server-fetch`) | 2026-12-08 | 92.7k | none | none | Inspiration only: robots.txt check per redirect hop, 5 MiB cap, private-IP block. Python runtime is a new dependency; README describes no content sanitising. |
| https://github.com/brave/brave-search-mcp-server | MIT | TS | 2026-12-08 | 1.6k | Brave Search API key required (needs verification on their docs; the old reference Brave server is archived) | none | Optional user-key search backend later; conflicts with ADR 0004 "no keys" if default. |
| https://github.com/tavily-ai/tavily-mcp | MIT | TS | 2026-11-18 | 2.5k | Tavily API key (hosted paid service) UNVERIFIED on pricing page | none | Not suitable as default. |
| https://github.com/nickclyde/duckduckgo-mcp-server | MIT | Python | 2026-09-04 | 1.6k | none | none | Inspiration for key-free search by scraping DuckDuckGo; scraping HTML is brittle and ToS risk UNVERIFIED. Python. |
| https://github.com/searxng/searxng | AGPL-3.0 | Python | 2026-12-06 | 40.3k | none, but self-hosted server | HIGH (AGPL) if bundled; a user-run instance called over HTTP is separate | Do not bundle. Could be a user-configured endpoint only. JSON API support not confirmed on the repo page. |
| https://github.com/firecrawl/firecrawl | AGPL-3.0 (SDKs/UI MIT) | TS | 2026-12-08 | 218k | Cloud needs `fc-` key; self-host needs Docker + Redis + Postgres + browser service; search goes through Cloud | HIGH (AGPL) | Do not bundle. Too heavy. |
| https://github.com/unclecode/crawl4ai | Apache-2.0 | Python | 2026-11-30 | 88.7k | none | none | Python plus browser; too heavy for Electron. Inspiration only. |
| https://github.com/assafelovic/gpt-researcher | Apache-2.0 | Python | 2026-11-28 | 31.1k | needs LLM and search keys (typical config; not confirmed here) | none | Whole agent that calls its own LLM; conflicts with ADR 0004. Inspiration only. |
| https://github.com/jina-ai/reader | Apache-2.0 | TS | 2026-12-06 | 12.3k | hosted r.jina.ai is a cloud service (ADR 0002/0005 conflict); self-host not assessed | none | Do not use hosted; inspiration only. |

## Prompt-injection helpers

| Repo | SPDX | Last push | Stars | Note |
|---|---|---|---|---|
| https://github.com/mrSamDev/llm-moat | MIT | 2026-06-05 | 1 | TS, zero-dep detection and sanitisation. Tiny, unproven. Inspiration only. |
| npm `@promptshield/sanitizer` | MIT (per socket.dev listing) | not checked | not checked | Strips invisible/normalisation artefacts only. Repo page not opened: UNVERIFIED. |

No official or widely adopted JS injection filter found. Search-result listings suggest these are rule-based and may miss paraphrased attacks. The spec's own `sanitize()` (length caps, tag/control-char stripping, wrapper break-out, URL checks) is small and tested; a library adds little. Unicode invisible-character stripping is worth adding to our function (idea from `@promptshield/sanitizer`).

## Findings against the spec

- No candidate does what slice 11 needs now: key-free search through the user's own Claude CLI with sources shown. Every search library either needs a key, a server or a non-JS runtime. The spec's one-shot WebSearch design stays.
- The spec's "page fetch" upgrade (out of scope today) is where reuse exists: Defuddle or Readability.
- Not verified here: whether the Claude CLI WebSearch output exposes links (spec task 1).

## RECOMMENDATION

1. Keep building the search path from scratch (one-shot WebSearch, `Searcher` port, `sanitize`, `query-guard`, `store`). No library replaces it; all alternatives need keys, servers or Python, or are AGPL.
2. Adopt later, for the page-fetch follow-up spec: Defuddle (MIT, TS, Markdown output) with linkedom or happy-dom. It would replace the spec's "Out of scope: fetching and reading full pages" with a small extraction step. Fall back to `@mozilla/readability` + jsdom + turndown (Apache-2.0/MIT) if Defuddle's Node bundle disappoints.
3. Borrow ideas, not code: the MCP fetch server's robots.txt, private-IP block and size caps, for the fetch step's SSRF guard. Never bundle SearXNG or Firecrawl (AGPL-3.0).
