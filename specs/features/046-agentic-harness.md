---
id: 046
title: Single agentic harness with sessions sidebar and chat tabs
status: approved
---

## Goal

A Claude-Code-style harness for content creators: one chat agent that discusses what the user wants, asks questions and calls **tool packs** (motion-graphics video, images, logos, brand kits, audio; later paid models and social automation). Every chat is a session in the sidebar and a tab.

## User stories

- As a creator, I describe what I want in one chat and the harness picks the right tools, so I never choose a "flow" first.
- As a creator, I see all my chat sessions in the sidebar and switch between open ones with tabs, so I can work on several things at once.
- As a creator, I ask the harness for a brand kit and it builds one with tools, so there is no separate brand-kit agent.
- As a maintainer, I add a new content type by adding one tool or skill, with no new page, store or IPC domain.

## Acceptance criteria

- [ ] There is one agent, one system prompt and one tool set; `ToolScope` (`generation | brand-kit`) is gone.
- [ ] The brand-session agent, `BrandSessionPage`, `brand-session` store and its IPC are removed.
- [ ] A brand kit can be created and edited by harness tools (`brand_*`), from chat, with no separate screen needed.
- [ ] A unified **Session** (id, title, createdAt, updatedAt, claude sessionId, chat log, outputs) is the only chat unit.
- [ ] The sidebar lists every session (newest first), with rename, delete and "New chat".
- [ ] Open sessions show as tabs above the chat; tabs can be closed and reordered; open tabs survive restart. At most 8 tabs (`MAX_TABS`); opening a 9th asks to close one.
- [ ] Every tool works with no API key. Tools needing a downloaded module (Chrome, ffmpeg, speech) say so and offer install.
- [ ] Tools exist for: still image/poster/PDF, video render, logo (SVG), brand kit, voiceover, music, web research.
- [ ] A session's outputs (files) are listed in the artifact panel and the gallery.
- [ ] Old data (generations, brand sessions, brand kits) is deleted on first launch; no migration.
- [ ] `pnpm check` passes.

## Design

- **UI:** `Shell` shows `SessionSidebar` (Astryx `SideNav` section) + `SessionTabs` + `ChatPage`. Library/Gallery/Setup stay as nav pages. Remove `BrandSessionPage`; `BrandPage` becomes a viewer of kits the harness made.
- **Logic:** keep `chat/turn.ts`, `agent/claude-cli.ts` and the MCP bridge (Claude CLI stays the engine, ADR 0004). Collapse `toolsForScope` to one list. Tools are grouped by domain under `src/main/tools/<domain>.ts`, each exporting `{ name, description, input (Zod), run }`, registered in one registry that feeds both MCP and `shared/agent-tools.ts`. `generation` concept is renamed to `session`.
- **IPC:** new `sessions:list|create|rename|delete|setTabs|getTabs` in a `contract-sessions.ts`; `chat:*` keyed by `sessionId`. Remove `brandsession:*`. `brand:*` reduced to read/list/delete (writes via tools).
- **Data:** `<data>/sessions/<id>/{session.json,chat.ndjson,outputs/}`; `<data>/ui/tabs.json`. Zod schemas in `src/shared/sessions.ts`.

## Tool packs (extensibility)

- A **tool pack** is a folder `src/main/tools/<pack>/` exporting `{ id, title, tier, requires, tools[], skill }`. Motion-graphics video (today's Hyperframes flow) is just the first pack.
- `tier`: `free` (this spec) | `paid` (future: Seedance, Kling, etc.; needs API key in Settings) | `automation` (future: YouTube/Instagram publishing). `requires`: modules (Chrome, ffmpeg, speech) and/or credentials.
- The registry loads all packs, hides tools whose `requires` are unmet (agent is told how to ask the user to install/configure), and gives the agent one tool list.
- Adding a free open-source tool = adding one pack; no new page, store or IPC domain. Paid and automation tiers are out of scope here but the pack shape must not need changing for them.
- Each pack ships its own internal `skill` (specialised guidance), appended to the system prompt only when the pack is available.
- Session start: the user's first message drives a discussion; the agent clarifies and then chooses packs. No "flow picker".

## Decisions (from review, 2026-12-10)

- **Images without keys:** posters, thumbnails, ads, logos and illustrations are designed as HTML/SVG and rendered (existing Chrome/Hyperframes frames). Users supply their own images as inputs. Specialised internal skills per type (YouTube thumbnail, poster, ad). No diffusion model in v1.
- **Element library:** the existing library (uploaded images etc.) is first-class. In the prompt box, a shortcut (`@`) lists elements; chosen ones are attached as references for that turn and usable in image and video tools.
- **Engines:** Claude CLI only for now, behind an `Engine` interface so Codex, Gemini, DeepSeek-style harnesses can be added later.
- **Dynamic tool loading (critical), per `docs/research/tool-context-management.md`:**
  - Each tool has a manifest: stable `<pack>_<verb>` name, version + schema hash, keyword-first one-line summary, example phrasings, core flag, deprecation info.
  - One in-memory catalog (MiniSearch, MIT) plus tombstones for removed tools. We own `find_tools`, `load_tools`, `run_tool` so it works on any engine.
  - 5-10 core tools always loaded; the starting pack's tools preloaded; the rest on demand. Core tools and system prompt stay fixed for a session (prompt-cache safe); breaking changes get a new name with a deprecated alias.
  - **The harness owns tool loading, not the engine.** Same behaviour on every engine: the MCP server lists only core tools + `find_tools`/`load_tools`/`run_tool` + tools this session has loaded, rebuilt each turn. We do NOT rely on the Claude CLI's `ToolSearch`; `--tools ''` stays, so ADR 0011 is unchanged.
  - **Engine port:** `Engine` = spawn/resume a turn, stream normalised events, connect to our MCP server, report capabilities (resume, images, min version). Claude CLI is the first adapter; Gemini/DeepSeek/Codex adapters implement only that port. No engine-specific logic in tools, catalog or sessions.
  - Gate in `pnpm check`: offline test that the right tool is in the top 5 for 90%+ of 100+ sample requests.
- **Concurrency:** many sessions/tabs are fine (tab cap stays). One global **job queue** for render, voice, still and later model calls, with worker count sized to the machine. Users see when a job waits.
- **Generation queue UI:** a bottom-bar button opens a sheet listing every job (session, step, status). A session waits for its job; on completion an event resumes the agent turn.
- **Permissions:** full access by default, no approvals. Tools declare `risk` (`local | network | publish`) in the pack type so approvals can be added later. No tool sends user data to third parties until paid packs exist.
- **Licences:** only MIT/Apache in the app. Separately downloaded tools show a licence-accept dialog before install; anything else needs the owner's permission first.
- **Brand kit:** guidance data (colours, fonts, voice, logo) kept consistent across a series (e.g. a YouTube playlist). Agent-created, strict Zod schema.
- **Slice order:** big-bang rewrite is accepted on this branch.

- **Architecture:** see `docs/HARNESS-ARCHITECTURE.md` (engine port, turn runner, catalog, job queue lanes, auto-resume on job completion, 3 concurrent turns, Claude Code CLI only, no Agent SDK).

## Prior art

Full notes: `docs/research/harness-prior-art.md`.
- Nimbalyst (MIT, Electron): session and process management ideas for parallel sessions. Crystal (MIT) is deprecated.
- opcode, claudecodeui: **AGPL, excluded** (ADR 0005); ideas only.
- LogoLoom (MIT, MCP, local SVG logos): candidate to adapt for the logo tool.
- `@modelcontextprotocol/sdk`: already in use; v2 split exists, stay on pinned v1 for now.
- Hyperframes (Apache-2.0), Chrome screenshot (existing `still`): keep for video and images.
- stable-diffusion.cpp (MIT): optional later for raster generation; model weights need a licence check.
- Unverified: satori/resvg MPL terms, libvips licence.
Choice: reuse the existing harness, MCP bridge and local modules; adapt LogoLoom ideas; build the session store and tabs ourselves.

## Out of scope

- Replacing the Claude CLI engine; paid or keyed image/video APIs (Seedance/Kling etc.) and YouTube/Instagram automation (future packs); migrating old data; raster AI image models (follow-up).

## Tasks (vertical slices, one commit each task)

Slice A, Sessions: [ ] `Session` schema + store + `sessions:*` IPC · [ ] rename generation→session across chat · [ ] sidebar list + New chat · [ ] tabs + persistence · [ ] wipe old data on launch.
Slice B, One agent: [ ] `Engine` port + Claude adapter (move `agent/claude-*`) · [ ] manifest + catalog + find/load tools + search eval ·  [ ] tool-pack registry (`ToolPack` Zod type, tier/requires gating), drop scope · [ ] wrap existing video/still/voice tools as packs · [ ] unified system prompt · [ ] remove brand-session code and page.
Slice C, Brand tools: [ ] `brand_create/update/set_logo/set_palette` tools · [ ] BrandPage read-only viewer.
Slice D, Content tools: [ ] logo (SVG) tool · [ ] still/poster/PDF tool · [ ] video tool · [ ] module-missing install prompt.
Slice E, Outputs: [ ] artifact panel + gallery read from session outputs.

## Open questions

- None. Decided: tab cap is a constant (8). Each tool ships its own internal specialised skill (prompt guidance bundled in the tool module, `src/main/tools/<domain>/skill.ts`, maintained in-repo, surfaced via the tool description), not user-facing skill files.
