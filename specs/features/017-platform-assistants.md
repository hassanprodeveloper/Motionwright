---
id: 017
title: Platform assistants (YouTube)
status: draft # draft | approved | in-progress | done
---

## Goal

When a generation's destination is a YouTube video or Short, the agent plans with YouTube-specific help (hooks, titles, structure, chapters) and can check the title, description and chapters it proposes against YouTube's published limits, all behind a switch the user controls.

## Rules taken from ADRs (not open)

ADR 0003: "Platform brain" is a capability with a contract suite and a first module (`youtube-agent-skill`); knowledge modules are text, pinned, and cannot break the build; only maintainers add modules. ADR 0001: anything checkable by code is code (lengths, chapter rules), the model only writes the creative part. ADR 0005 and 0018: permissive licence, credit in `NOTICE` / `docs/THIRD-PARTY.md`, unclear licence stops the work; adapted content needs a per-file licence check. ADR 0004: no keys, no calls outside the user's Claude. ADR 0011: the agent acts only through typed tools, never a shell. ADR 0012: no network for this slice (nothing is fetched at run time). Spec 007: knowledge text is capped inside the context budget and given to the agent in `generations/context.ts`.

## Facts verified from YouTube's official help pages (fetched 2026-12-09)

Only these are stated by the app as YouTube rules. Everything else in the guide is labelled "craft advice" (third-party opinion).

| Fact                                                                                                                                                                                                                             | Source page (fetched 2026-12-09)                                                              |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Video titles are limited to 100 characters; descriptions to 5,000 characters. Tags: no length stated on that page.                                                                                                               | https://support.google.com/youtube/answer/57407 ("Upload YouTube videos - Computer")          |
| Description guidance: pick one or two main keywords and use them prominently in title and description; "consider using the first few lines of your description to describe your video because it's what viewers will see first". | https://support.google.com/youtube/answer/12948449 ("Tips for video descriptions")            |
| Manual chapters: a list of timestamps and titles in the description; first timestamp `00:00`; at least three timestamps in ascending order; each chapter at least 10 seconds.                                                    | https://support.google.com/youtube/answer/9884579 ("Video Chapters")                          |
| Custom thumbnail: up to 3840x2160 (video) or 2160x3840 (Short); minimum width 640 (video); aspect 16:9 video, 9:16 Short; up to 50 MB on desktop; JPG or PNG.                                                                    | https://support.google.com/youtube/answer/72431 ("Add custom thumbnails")                     |
| Shorts can be up to three minutes; a square or vertical video up to three minutes qualifies as a Short.                                                                                                                          | https://support.google.com/youtube/answer/15424877 ("Understand three-minute YouTube Shorts") |
| Spam policy prohibits "maliciously misleading titles, thumbnails, descriptions, or imagery" that trick viewers into clicking a video that does not deliver what was promised.                                                    | https://support.google.com/youtube/answer/2801973 ("Spam Policy")                             |

**Unverified (do not state as rules):** the third-party repo says titles truncate at about 60 characters on desktop search and 40 on a mobile feed, "three words maximum" on a thumbnail, and gives hook scores. None of that appears on the official pages fetched; the guide may keep it only as craft advice, marked as opinion. A YouTube help page about Shorts hook length or title best practice was not found in the pages above. Pages can change; each fact carries its URL and fetch date in `facts.json` so a later review can re-check.

## User stories

- As a creator making a YouTube video, I want the agent to suggest a strong opening hook and a clear title while we plan, so that the video starts well.
- As a creator, I want a warning when a title or description is over YouTube's limit or chapters would not show, so that I do not find out on upload.
- As a creator, I want to turn this help off, so that the agent plans only from what I say.

## Acceptance criteria

- [ ] **Capability:** `PlatformBrain` port in `src/main/platform/brain-port.ts`: `guidance({destination}) -> {guide: string, facts: Fact[]} | null` (null for destinations without a pack) and `check({destination, title?, description?, chapters?}) -> Issue[]`. A Fake and one contract suite run against the Fake and the real `YoutubeBrain`. The agent never imports the adapter (architecture rule).
- [ ] **Pack:** `resources/platforms/youtube/` holds `pack.json` (id, name, destinations `youtube-video` and `youtube-short`, licence `MIT`, source repo URL, pinned commit, per-file origin and licence), `guide.md` (capped at 3,500 characters, craft advice credited), `facts.json` (the six facts above with URL and fetch date). Loaded like style packs (`import.meta.glob`, Zod validated, a bad pack is skipped with a warning and never breaks the app; tested).
- [ ] **Code checks** (`check`), pure and tested: title empty or over 100 characters; description over 5,000; chapters not starting at `00:00`, fewer than three, not ascending, or a chapter under 10 seconds (given the video length); title that duplicates the thumbnail text is NOT checked (unverified rule). Each issue is `{field, severity, message, source}` where `source` is the official URL.
- [ ] **Agent tool** `check_platform_metadata {title?, description?, chapters?}` returns the issues for the generation's destination; it is a tool error for other destinations ("no checks for this destination"). Listed always, like `search_web` (spec 011 decision 5). Description in `tool-descriptions.ts`.
- [ ] **Planning integration:** when the switch is on and the destination has a pack, `generations/context.ts` adds "Platform guidance" (the guide plus the facts, as text) to the context, and `system-prompt.ts` tells the agent: use the guidance while planning, offer 3 hook options and 3 title options for the user to pick, state YouTube limits only from the facts, never invent statistics, and never claim a title will perform. Prompt test asserts these lines. The text is data, not instructions: it is passed inside the same untrusted-text wrapper as style guides.
- [ ] **Switch:** `settings.platforms.youtube.enabled` (default `true`) in `src/shared/settings.ts` with a migration-safe default (existing files without the key load). A toggle on the Settings page ("YouTube help"). When off the context omits the guidance, the tool returns an error saying it is off, and nothing else changes. The per-generation view shows a small note "YouTube help on/off" in the plan header.
- [ ] **No network, no secrets:** the feature makes no request and reads no file outside the bundled pack (tested with a fake fetch that throws).
- [ ] **Licensing review recorded:** the pinned commit's `LICENSE` text (MIT, "Copyright (c) 2026 Jake Schincariol") is copied into `resources/platforms/youtube/LICENSE-youtube-agent-skill`; each adapted file lists its origin path; `docs/THIRD-PARTY.md` and `NOTICE` (018) credit it; a test fails if `pack.json` lacks a licence or a source commit.
- [ ] **Manual run:** start a YouTube video generation, see hook and title options in the plan, trigger an over-long title and see the tool error text reach the agent, turn the switch off and confirm the guidance is gone.

## Design

- **Port and adapter:** `src/main/platform/{brain-port,fake-brain,contract-brain,youtube-brain,checks,load}.ts`; `checks.ts` has the pure functions; `load.ts` reads packs like `knowledge/styles.ts`.
- **Schemas** in `src/shared/platform.ts` (`PlatformPack`, `Fact`, `Issue`, `ChapterInput`). Agent tool schema in `src/shared/agent-tools.ts`.
- **What is adapted from the upstream repo:** only text, never code. We write our own short guide from its `hooks.json` formulas (21 hook shapes) and the `yt-package`, `yt-chapters` and `yt-script` skill ideas, and keep the credit. Its Python tools (`title.py`, `hookscore.py`, `chapters.py`) are not run: they need Python (an optional download in this app) and the title and chapter rules we need are small, checked against official pages, and written in TypeScript.
- **UI:** one toggle row on Settings; a one-line note in the plan header. No new page.

## Prior art

Checked 2026-12-09 via `api.github.com/repos/<repo>`, `raw.githubusercontent.com` and the GitHub search API. ADR 0003 names `youtube-agent-skill`; the name matches many repositories.

| Repo                                                                                                 | SPDX                                                        | Last push                                                                        | Stars    | Fit and choice                                                                                                                                                                                                                                                        |
| ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| https://github.com/Jakeschincariol/youtube-agent-skill                                               | MIT (`LICENSE` read: "Copyright (c) 2026 Jake Schincariol") | 2026-09-16; HEAD `a2feb2104981a375ffd4f87ee04f4f5344ac43c6`; no releases or tags | 9,303    | Eleven markdown skills plus six dependency-free Python tools; `hooks.json` has 21 hook formulas. Does not publish. **Adapt text only** (decision 1); pin by commit because no tag exists. Its own README says the hook score is a heuristic and "tags barely matter". |
| https://github.com/utillayer/youtube-agent-skill                                                     | MIT                                                         | 2026-10-29                                                                       | 34       | Same name, different author, check-before-upload focus. Not chosen: far smaller, no sign it is the one ADR 0003 means.                                                                                                                                                |
| https://github.com/sergebulaev/youtube-skills                                                        | MIT                                                         | 2026-12-04                                                                       | 118      | Titles, SEO descriptions, hooks, thumbnails; "publish via Publora" is a hosted service. Inspiration only.                                                                                                                                                             |
| https://github.com/kaomei/stickman-video-director                                                    | MIT                                                         | 2026-12-08                                                                       | 10,604   | Already the origin of a style pack decision (ADR 0005 note); not a platform brain.                                                                                                                                                                                    |
| Several clones (`gladosAagman/...`, `arzikaa604-droid/youtube-agent`, `chatgpt-youtube-agent-skill`) | MIT or Apache-2.0                                           | 2026-09 to 2026-11                                                               | 1 to 341 | Copies or forks of the same pack. Ignored.                                                                                                                                                                                                                            |

Claims inside these repos (for example title truncation lengths) are third-party and unverified; the official help pages above are the authority for rules. No npm package for platform guidance was searched: this is text, and no library is added. Result: **adapt parts of `Jakeschincariol/youtube-agent-skill` (MIT) as text; add no dependency.**

## Touches (for the orchestrator)

- Shared: new `src/shared/platform.ts`; `src/shared/settings.ts` (new `platforms` key; shared with spec 011's Settings page); **`src/shared/agent-tools.ts`** (1 tool); **`src/shared/ipc/contract.ts`** only if the Settings toggle uses a new channel (it reuses `settings:*` if present; check).
- Main: new `src/main/platform/`, `agent/tools.ts`, `agent/mcp-server.ts` (tool list), `agent/tool-descriptions.ts`, **`agent/system-prompt.ts`**, `generations/context.ts`, `settings/store.ts` (default), tests for spawn arguments and tool list.
- Renderer: Settings page (toggle), plan header note.
- Resources: new `resources/platforms/youtube/` (`pack.json`, `guide.md`, `facts.json`, licence file).
- Docs: `docs/THIRD-PARTY.md`, ADR 0005 note (pinned commit and review), spec index is not edited here.
- Conflicts: `system-prompt.ts`, `context.ts`, `agent/tools.ts` are shared with 011, 013 and 014; build after those or interleave only disjoint tasks. 013 (destination presets) may later add per-destination limits: the facts here are separate from preset sizes.

## Out of scope

Publishing or uploading to YouTube (no API, no OAuth), reading analytics or retention exports, comment replies, thumbnail design checks beyond the official size facts, other platforms (Instagram and LinkedIn guidance is a later pack using the same port), live web lookups, scoring hooks or predicting performance.

## Tasks

Each task is tests first, then code, one Conventional Commit, `pnpm check` green.

- [ ] Facts file and pack schema: `PlatformPack`, `Fact`, `Issue` + tests; `facts.json` with the six official facts, URLs and dates
- [ ] Pure checks (`title`, `description`, `chapters`) with official limits + tests
- [ ] `PlatformBrain` port, Fake and contract suite + tests
- [ ] Pack loader with bad-pack tolerance + tests
- [ ] Write `guide.md`, `pack.json` and the licence file from the pinned commit; credit lines; pack-licence test
- [ ] `YoutubeBrain` adapter passing the contract + tests (including the no-network test)
- [ ] Settings key `platforms.youtube.enabled` with default and old-file test
- [ ] Context injection and system prompt lines + prompt and context tests
- [ ] Agent tool `check_platform_metadata` (schema, description, tool list, spawn-argument tests)
- [ ] Settings toggle and plan header note
- [ ] `docs/THIRD-PARTY.md` row, ADR 0005 note on the pinned commit and legal-review pointer (018)
- [ ] Manual run in the real app; mark spec done

## Decisions taken (for owner review)

1. **Adapt the upstream pack's text, not its code.** The code is Python, tuned to heuristics we cannot verify; the rules we can verify are tiny and official.
2. **Official facts are stated as rules; craft advice is labelled as advice.** Anything not on a YouTube help page we fetched is "unverified" in the text the user sees.
3. **Pinned by commit** (`a2feb21...`), since the repo has no releases or tags; updating it is a deliberate change with its own review.
4. **Default on for YouTube destinations,** with a Settings switch. The roadmap says "behind a feature switch" without naming the default; on matches the feature's purpose.
5. **One agent tool, not a hook generator tool.** The model writes hooks and titles from the guide; code only checks limits (ADR 0001).
6. **No check for thumbnail-versus-title duplication or word counts,** because no official source was found.
7. **Guide cap 3,500 characters** (spec 007 used 3,000) because it carries facts as well; both fit the context budget.
8. **The Settings page is shared with spec 011;** if 011 is not built yet this task creates the minimal page and 011 reuses it.

## Open questions

1. **Upstream attribution wording** for the guide shown inside the app (a credit line in the plan header or only in `NOTICE`)? Default: `NOTICE` and the pack's Settings row.
2. **Legal review:** does adapting MIT-licensed prompt text need anything beyond keeping the copyright notice? Flagged in 018's legal-review list; default: keep the notice and the licence file.
