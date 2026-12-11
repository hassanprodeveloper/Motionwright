# Motionwright PRD: the creator harness

Status: Approved direction · Date: 2026-12-11 · Branch: `feat/agentic-harness` (target `main`)
Decisions: ADR 0020–0023 · Architecture: `docs/HARNESS-ARCHITECTURE.md` · Build plan: `docs/BUILD-PLAN.md`

## Vision

A desktop agentic harness for content creators, like Claude Code or Orca but for content. The user opens a chat and says what they want. The agent asks questions, discusses, then makes it with tools: motion-graphics video, posters, thumbnails, ads, logos, brand kits, voiceover and music. Motion graphics are one tool pack among many. We start with free, open-source, local tools; paid model APIs (Seedance, Kling, etc.) and YouTube/Instagram automation are later tool packs.

## Users and jobs

- **Creator** (YouTuber, marketer, small business): "make me a YouTube thumbnail from this photo", "build my brand kit", "a 30 s launch video in my brand", "a logo for my channel".
- **Maintainer**: adds a new open-source tool as one pack, without new pages, stores or IPC domains.

## Requirements (v1 of the harness)

### R1 Sessions, sidebar, tabs
- Every chat is a **session**. The sidebar lists all sessions by last activity (most recent first), with status, rename, delete and "New chat".
- Open sessions appear as **tabs** above the chat (max 8); tabs reorder, close and survive restart.
- Status per session: working · needs you · done · failed · idle; stale "working" resets to idle on boot.
- Home is the "new chat" landing (prompt box + recent sessions).

### R2 One harness, swappable engine
- One agent and system prompt; Claude Code CLI is the first engine behind an `Engine` port (ADR 0020).
- At most 3 turns run at once (setting); messages typed during a turn can steer now or queue.

### R3 Tools and dynamic loading
- Tools come in **packs** (folder per pack, manifest, internal skill). Tier `free` now; `paid` and `automation` later, same shape.
- Sessions start with core + discovery tools; the agent finds and loads others on demand (ADR 0021).
- Tools whose requirements are missing (Chrome, ffmpeg, speech runtime) say so and offer install; separately downloaded tools show a licence-accept dialog first.

### R4 Free tool packs in v1
- **video**: motion-graphics video via HyperFrames (write composition, draft render, final render).
- **image-design**: posters, YouTube thumbnails, ads, social posts, sliders, PDF posts as HTML/SVG rendered to PNG/PDF; user images as inputs.
- **logo**: SVG logo concepts, export PNG/SVG.
- **brand-kit**: create/update kits (palette, fonts, logo, tone, voice) with a strict schema; kits keep a series consistent.
- **audio**: voiceover (local speech runtime), music (generated or library), captions.
- **research**: web search and page fetch (on by default, switchable).
- **studio** (core): ask questions, show plan, set brief, record notes, platform metadata check, destination presets.

### R5 Jobs and the queue
- Heavy work runs as jobs in one global queue with lanes sized to the machine (ADR 0022).
- The bottom bar shows a queue button; its sheet lists every job: session, step ("voice is being generated"), progress, status, cancel.
- When a job the agent waits on finishes, the session resumes automatically.

### R6 Quality
- Creative packs have **verify** tools: code checks (overflow, safe area, contrast, timing, brand palette/fonts) then a contact sheet the agent looks at; max 3 passes.
- Brand palette and fonts are enforced by verify; the rest of the kit is advisory.

### R7 Element library and @-mentions
- Library holds images, logos, voices, music, fonts the user uploads (and outputs they pin).
- Typing `@` in the prompt box lists elements; chosen ones attach as references for that turn and are usable by image and video tools.

### R8 Outputs, gallery, collections, storage, activity
- A session makes **outputs** (video, image, pdf, logo, audio, brand kit), each with versions; rollback per output.
- Gallery lists outputs across sessions; collections group outputs; storage shows disk use and clears/exports; activity shows logs and tool calls.
- Settings and Setup stay (engine status, modules, research switch, max concurrent turns).

### R9 Data
- Files only (ADR 0002). Old data (generations, brand sessions, brand kits) is deleted on first launch; no migration.

## Non-goals (v1 of the harness)

Paid model APIs, API-key storage, YouTube/Instagram publishing, second engine adapter, diffusion models, approvals UI (tools declare `risk` so it can be added), cross-session memory.

## Success criteria

- A creator can go from "make me a thumbnail for this video" to an exported PNG in one session without picking a flow.
- Tool search eval ≥ 90 % top-5; scenario evals pass on the fake engine; `pnpm check` green.
