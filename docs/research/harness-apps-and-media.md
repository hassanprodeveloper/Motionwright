# Harness apps, media agents and job queues: prior art for spec 046

Researched 2026-12-10 for `specs/features/046-agentic-harness.md` (sessions sidebar and tabs, global job queue with a queue sheet, element library with `@`, brand kit, later paid model packs and YouTube/Instagram automation).
Sources are primary: GitHub repos (read via `gh api`), vendor docs and product pages. Licences come from the GitHub licence API or the LICENSE file itself.
**[unverified]** marks claims I could not confirm in a primary source.

---

## 1. Multi-session desktop agent apps

### Orca (stablyai/orca) - MIT, Electron, very active
- **Model:** project, then worktree (workspace), then tabs/panes/splits. An *agent session* is "one CLI agent running in one terminal in one worktree". [agents-sessions.mdx](https://github.com/stablyai/orca/blob/main/docs/site/content/docs/model/agents-sessions.mdx)
- **Status glyphs** are shared by tabs and sidebar rows: spinner = working; amber `?` = waiting on you (feeds a sidebar "Needs You" count); emerald check/dot = done; red = blocked/failed; gray = idle; nothing = not an agent. State comes from OSC terminal titles plus agent hooks.
- **Dashboard (experimental, now withdrawn for new users):** a kanban with columns Needs You / Working / Done / Idle. Idle means no completion report for about 30 min and is hidden by default. Cards show the session name, a preview of the last message and the age. Only "Needs You" (amber) and "Done" (green) cards are tinted: "tint means look here".
- **Restart chip:** when the agent process exits, the tab offers a one-click restart in the same directory.
- **Persistence:** a background daemon owns the PTYs, so agents survive a quit, an app crash or an auto-update relaunch, and the app warm-reattaches on the next launch. A reboot kills the processes, but the layout and scrollback come back. "Quit Completely" kills every session. [session-restore.mdx](https://github.com/stablyai/orca/blob/main/docs/site/content/docs/model/session-restore.mdx)
- **Notifications:** a working-to-idle transition fires an OS notification, a sound and a chip. For *structured chat*, a finished turn only marks the tab and workspace **unread**, with no OS ping. Failed or cancelled turns leave no unread mark. A header bell lists unread items across workspaces, a click jumps to the pane, and the macOS Dock badge mirrors the count. Users can mute per workspace and pick custom sounds. [notifications.mdx](https://github.com/stablyai/orca/blob/main/docs/site/content/docs/notifications.mdx)
- **Hooks that survive restart:** hook endpoints are written to `{userData}/agent-hooks/endpoint.env` and re-read on every call, so long-lived processes don't POST to a dead port. [hooks-memory.mdx](https://github.com/stablyai/orca/blob/main/docs/site/content/docs/agents/hooks-memory.mdx)

### Nimbalyst (nimbalyst/nimbalyst, formerly Crystal) - MIT, Electron
- Parallel sessions each run in a worktree. There is a session kanban, search and resume of sessions, session-to-file linking, and a dashboard showing "which agents need you and which are still working". **Queue next tasks:** "keep the pipeline full". The iOS companion pushes a notification when an agent waits. [README](https://github.com/nimbalyst/nimbalyst)
- **Storage:** PGLite (Postgres in WASM) in a Node worker thread. The `ai_sessions` table holds `title`, `session_type` (`session|workstream|blitz`), `parent_session_id`, `worktree_id` and `provider_session_id`. There is also a `session_files` table, and queued prompts are stored as entities (`QueuedPromptEntity`). [DATABASE_SCHEMA.md](https://github.com/nimbalyst/nimbalyst/blob/main/docs/DATABASE_SCHEMA.md)
- **Crystal (stravu/crystal, MIT, says "Crystal is now Nimbalyst"):** session statuses are `initializing | running | waiting | stopped | completed_unviewed | error`. `completed_unviewed` is worth copying: done, but the user hasn't looked yet. It uses SQLite migrations in `main/src/database/migrations`. [StatusIndicator.tsx](https://github.com/stravu/crystal/blob/main/frontend/src/components/StatusIndicator.tsx)

### Emdash (generalaction/emdash) - Apache-2.0, Electron
- Runs agents in separate worktrees, locally or over SSH. It adds marked lifecycle hooks to each agent's config, which "track status, enable notifications, and support resuming sessions". App state lives in a local SQLite database (Drizzle). [README](https://github.com/generalaction/emdash)
- **Conversation row:** `agentStatus` (`working | awaiting-input | idle`) plus `agentStatusSeen`. **On boot it resets stale `working`/`awaiting-input` to `idle`**, because no process survived. [reset-stale-tui-agent-statuses.ts](https://github.com/generalaction/emdash/blob/main/apps/emdash-desktop/src/core/features/conversations/node/reset-stale-tui-agent-statuses.ts)

### Vibe Kanban (BloopAI/vibe-kanban) - Apache-2.0, Rust + web
- Each task attempt is a workspace with a branch, terminal and dev server. The `execution_processes` table has `process_type` (`setupscript|codingagent|devserver`), `status` (`running|completed|failed|killed`), the command, `exit_code`, `started_at` and `completed_at`, with an index on status. This is a clean schema for a job record. [migration](https://github.com/BloopAI/vibe-kanban/blob/main/crates/db/migrations/20250620212427_execution_processes.sql)

### opcode (winfunc/opcode) and claudecodeui (siteboon/claudecodeui) - AGPL-3.0
- Excluded by ADR 0005. Ideas only, already covered in `harness-prior-art.md`.

### Conductor (conductor.build) - closed source
- Each task gets its own "workspace, branch, files, terminal, diff, and review path". Several agents in one workspace share the branch. The guidance is to use separate workspaces for independent work and one workspace for review/fix loops. [docs](https://www.conductor.build/docs/), [parallel agents](https://www.conductor.build/docs/concepts/parallel-agents)
- Status and notification UX is not documented on those pages **[unverified]**.

### Claude Code desktop - proprietary
- "Each conversation is a session: it has its own chat history and project folder." The sidebar lists sessions and can run several in parallel.
- Navigation: Cmd+N for a new session, Ctrl+Tab to switch, split view and new windows. Worktree is opt-in per session (`.claude/worktrees/`). Rename via the title bar. Sessions can be archived, with auto-archive when a PR merges.
- An **OS notification fires when a session finishes and you aren't viewing it**.
- A **Background tasks pane** lists subagents and background shell commands with output and a stop button.
- Claude can list, read and message other sessions (the 20 most recent). [docs](https://code.claude.com/docs/en/desktop)

### Cursor / Windsurf agent panes - proprietary
- `cursor.com/docs/background-agent` now redirects to **Grok Build** "Cloud Agents (formerly Background Agents)". These run in cloud VMs, any number in parallel. The sidebar shows progress "rings" (seen only in a figure caption) **[unverified UX detail; the branding change is odd, verify before citing]**. [page](https://docs.grok.com/build/agents-window/cloud-agent)
- Windsurf Cascade (docs now under Devin, Cascade marked legacy):
  - Several Cascades can run at once, switched from a dropdown. Worktrees isolate them, and deleting a conversation deletes its worktree.
  - **Queued messages:** Enter queues a message while the agent works, Enter on an empty box sends the next queued one, and queued items can be deleted.
  - `@`-mention a past conversation to pull its summaries and checkpoints. [docs](https://docs.devin.ai/desktop/cascade/cascade)

---

## 2. Media and creative agent systems

### ComfyUI
- **Server protocol:** submit the whole workflow (it is snapshotted at submit time) and get a `prompt_id`. WebSocket messages are `status` (with `queue_remaining`), `execution_start`, `execution_cached`, `executing` (node, or `None` at the end), `progress` (`value`/`max`), `executed`, `execution_success`, `execution_error` and `execution_interrupted`. Completion = `execution_success`. [messages](https://docs.comfy.org/development/comfyui-server/comms_messages), [overview](https://docs.comfy.org/development/comfyui-server/comms_overview)
- **artokun/comfyui-mcp (MIT):** the most relevant agent design found. [README](https://github.com/artokun/comfyui-mcp)
  - `enqueue_workflow` returns a `prompt_id` immediately, without blocking.
  - A single `queue` tool covers `list/status/move/edit/cancel/cancel_queued/clear`. Cancel escalates: interrupt, verify, `/free`, and reports `WEDGED` if the job won't die.
  - A **PostToolUse hook "Job completion notify"** injects summaries of finished jobs into the conversation.
  - A background `monitor-progress.mjs` follows the WebSocket "instead of polling `queue` in a loop".
  - A **PreToolUse VRAM watchdog** warns when free GPU memory is under 1 GB.
  - `list_packs check_runtime` classifies a workflow as local/api/mixed, so the agent **asks before spending paid credits**.
  - A SQLite `generations.db` keys models by content hash.
- **Other ComfyUI servers:** joenorton/comfyui-mcp-server (Apache-2.0) and ATH-MaaS/Pixelle-MCP (MIT). Comfy-Org also ships its own Cloud MCP and agent tools, linked from the artokun README (not verified further).

### HyperFrames (heygen-com/hyperframes) - Apache-2.0 (already our video engine)
- The CLI takes `--json` everywhere. Failures print `✗` plus a `Fix:` line and exit non-zero.
- `render --workers <n|auto>`, where **each worker spawns Chrome (~256 MB)**. `render --batch rows.json` renders many variants. A long render can be detached and waited on with a log grep for `Render (complete|failed)`.
- Hosted paths: `cloud render`, `lambda` and `cloudrun`.
- Source: local skill `hyperframes-cli` v0.10.5 (`SKILL.md`, `references/preview-render.md`). The repo fixtures `src/main/render/fixtures/hyperframes-draft.stdout.txt` show "auto workers (16 cores usable)" choosing 5 workers.

### Remotion - custom source-available licence (NOT OSI)
- **Licence:** free for individuals, for-profits with up to 3 employees and non-profits. Larger companies need a company licence. "Not allowed to copy or modify Remotion code for the purpose of selling … your own derivate." [LICENSE.md](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md)
- **Verdict:** ideas only for us.
- **Ideas worth taking:**
  - `renderMedia` `onProgress` reports `renderedFrames`, `encodedFrames`, `progress` and `stitchStage` (`encoding|muxing`).
  - `concurrency` defaults to "half of the CPU threads, capped at 8".
  - `cancelSignal` cancels a render. [renderMedia](https://www.remotion.dev/docs/renderer/render-media)
- **Agent skills:** `remotion-dev/skills` covers create/render/markup/captions/elements, and there is an MCP server from v4.0.540 for project and licence admin. The skills repo has **no licence file**, so it is not reusable. [skills docs](https://www.remotion.dev/docs/ai/skills)

### Paid generation APIs: all asynchronous, submit then poll or webhook

| Provider | Submit → id | States | Push | Notes |
|---|---|---|---|---|
| fal.ai | `POST queue.fal.run/{owner}/{app}` → `request_id` + `status_url`/`cancel_url`/`queue_position` | `IN_QUEUE`(position) → `IN_PROGRESS`(logs) → `COMPLETED` | `fal_webhook` / `webhookUrl`, may retry, dedupe by `request_id`; **SSE** `/status/stream` | Retries 503/504/conn errors up to 10× (`X-Fal-No-Retry`). Cancel returns 200/202 `CANCELLATION_REQUESTED`/400/404. `X-Fal-Queue-Priority: low`. Media URLs expire, so download them. [docs](https://fal.ai/docs/model-apis/model-endpoints/queue) |
| Replicate | prediction id | `starting`→`processing`→`succeeded`/`failed`/`canceled`; `aborted` = deadline before start (not billed) | `webhook` + `webhook_events_filter` `start|output|logs|completed` (output/logs throttled to 500 ms) | 30 min run limit. [lifecycle](https://replicate.com/docs/topics/predictions/lifecycle), [webhooks](https://replicate.com/docs/topics/webhooks/setup-webhook) |
| Higgsfield | `request_id`; `GET /requests/{id}/status` | queued/in-progress (client classes), terminal `completed|failed|nsfw` | `hf_webhook`, terminal only, retried up to 2 h, dedupe by `webhook-id` | Two API hosts appear in the docs. Search summary only **[partly unverified]**. [docs](https://docs.higgsfield.ai/docs/concepts/requests.md) |
| Kling | `task_id` | `submitted|processing|succeed(ed)|failed`; **spelling differs by field and version** | `callback_url` on every status change | Accept both spellings. [callbacks](https://kling.ai/document-api/api/get-started/callbacks.md) (search snippet; SPA page not fetched) **[partly unverified]** |
| Seedance (BytePlus ModelArk) | `POST /contents/generations/tasks` → id; `GET …/tasks/{id}` | → `succeeded` | webhook mentioned | `video_url` cleared **24 h** after the task finishes (per Comfy router docs) **[unverified at BytePlus]**. [create](https://docs.byteplus.com/docs/en/modelark/create-video-generation-task-api.md) |

- **Key consequence for a desktop app:** webhooks need a public URL, and we have none without a relay. So **poll, or use SSE where offered (fal)**. Persist the provider `request_id` so a job survives an app restart and can be re-polled or cancelled. Download outputs right away, because provider URLs expire (fal media expiry, Seedance 24 h).

### Hosted creative MCP servers (observed in this session's tool manifests, 2026-12-10)
- **Higgsfield MCP:**
  - Batch tools (`generate_*_batch`), then `jobs_wait` with `timeout_seconds <= 15`, so waiting is bounded and the agent doesn't block for minutes. Also `job_display` and `show_generation_by_ids`.
  - `estimate_*_cost` and `*_quote` tools, plus a `max_credits` budget on generation.
  - `elements_create/search/assign/organize` form an element library, and `ads_studio_create_brand` is a brand object.
  - The instructions say "do not chain status checks".
- **Creative Flow MCP:**
  - "Resolve named references before generating": `list_elements`, then `search_assets` by name. Use `@Name` in the prompt and set `expected_reference_count`.
  - On an ambiguous match, **ask the user**. Never invent an asset id. A generate call returns an authoritative status, so "never poll in a loop".
- These are vendor-authored instructions, not docs pages. Treat them as design evidence, not API contracts.

### Content automation (n8n, social APIs)
- **n8n: "Sustainable Use License", not OSI, so ideas only.** [LICENSE.md](https://github.com/n8n-io/n8n/blob/master/LICENSE.md)
  - Its Wait node resumes after an interval, at a set time, on a webhook (`$execution.resumeUrl`) or on a form submit.
  - Waits **under 65 s stay in memory**. Longer ones offload the execution to the DB. [Wait node](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.wait/)
  - This is the same pattern as our "session waits for job, event resumes the turn".
- **YouTube Data API:** resumable upload: start a session, take the `Location` URI, then PUT the bytes. To resume, send an empty PUT with `Content-Range: bytes */N`, read the 308 `Range` header, and continue from the next byte. Use backoff on 5xx with `Retry-After`. A 404 means the session expired, so restart. [guide](https://developers.google.com/youtube/v3/guides/using_resumable_upload_protocol)
  - Quota cost and the "unverified apps upload private only" rule were not on that page **[unverified]**.
- **Instagram Graph API:**
  - Flow: create a container (`POST /<IG_ID>/media`), poll `status_code` (`IN_PROGRESS|FINISHED|ERROR|EXPIRED|PUBLISHED`) "once per minute for no more than 5 minutes", then `media_publish`.
  - Containers expire after 24 h.
  - The **media URL must be public** (they cURL it), unless you use resumable upload, which needs Facebook Login for Business.
  - Professional account required. 100 API posts per rolling 24 h (the page also says 50 for carousels; inconsistent). [docs](https://developers.facebook.com/docs/instagram-platform/content-publishing)
- **MCP servers:**
  - `anwerj/youtube-uploader-mcp` (MIT): local OAuth2 with a user-supplied `client_secret.json`, multi-channel, auto refresh, scheduling, thumbnails, captions, synthetic-content disclosure. Re-auth is needed when scopes change.
  - `ZubeidHendricks/youtube-mcp-server`, `anaisbetts/mcp-youtube`, `kimtaeyoon83/mcp-server-youtube-transcript`: all MIT.
  - Instagram servers are small or young (e.g. `Bob-lance/instagram-engagement-mcp` MIT, 47 stars).
  - `pipeboard-co/meta-ads-mcp` has an "other" licence, so check it before use.

### Key storage
- **Electron `safeStorage`:** Keychain on macOS, DPAPI on Windows, libsecret/kwallet on Linux.
- **Warning:** on Linux, `basic_text` means a hardcoded password, i.e. no protection.
- **The sync API is deprecated and slated for removal in Electron 46.** Use `encryptStringAsync`/`decryptStringAsync`, which returns `shouldReEncrypt`, and `isAsyncEncryptionAvailable()`. We are on Electron ^45.6, so build on the async API now. [docs](https://www.electronjs.org/docs/latest/api/safe-storage)

---

## 3. Comparison table

| App/system | Licence | Unit of work | Status model | Notify | Persist / restart | Reusable? |
|---|---|---|---|---|---|---|
| Orca | MIT | worktree → tabs/panes → agent session | working / needs-you / done / failed / idle | OS + sound (PTY), unread only (chat), bell, Dock badge | daemon keeps PTYs; layout restore | yes (ideas + code) |
| Nimbalyst | MIT | session (+workstream) in worktree | dashboard "needs you / working"; queued prompts | push (iOS) | PGLite | yes |
| Crystal | MIT (deprecated) | session in worktree | `…waiting/completed_unviewed/error` | settings + hook | SQLite migrations | yes, frozen |
| Emdash | Apache-2.0 | conversation in worktree | working / awaiting-input / idle + seen flag | via agent hooks | SQLite; stale reset on boot | yes |
| Vibe Kanban | Apache-2.0 | task attempt → execution processes | running/completed/failed/killed | toast | SQLite | yes |
| Claude Code desktop | proprietary | session | running/finished; background tasks pane | OS when not viewing | local + cloud | ideas |
| Conductor | proprietary | workspace | n/a | n/a | n/a | ideas |
| Cascade/Grok Build | proprietary | conversation / cloud agent | queued messages | n/a | n/a | ideas |
| opcode, claudecodeui | AGPL | sessions | - | - | - | ideas only |
| ComfyUI + artokun MCP | GPL-3.0 core / MIT MCP | prompt_id job | WS events | hook injects completion | SQLite history | MCP ideas/code |
| HyperFrames | Apache-2.0 | render job | CLI progress / `--json` | - | - | in use |
| Remotion | source-available | render | onProgress | - | - | ideas only |
| fal / Replicate / Higgsfield / Kling / Seedance | commercial APIs | request/task id | queued → running → terminal | webhook (needs public URL) / SSE / poll | provider keeps id; URLs expire | adapters |
| n8n | Sustainable Use | execution | wait → resume | resumeUrl | DB after 65 s | ideas only |

---

## 4. Patterns to copy

1. **One status vocabulary everywhere (Orca).** Use the same glyph on the tab, the sidebar row and the queue sheet: `working | needs-you | done-unseen | failed | idle`. Add Crystal's `completed_unviewed` / Emdash's `seen` flag so "done" turns quiet once viewed. Tint only states that need attention.
2. **Notification tiers (Orca, Claude desktop):**
   - A chat turn that finishes while you're on another tab marks the tab and session unread, with no OS ping.
   - An OS notification goes out only when the app is unfocused, or for long jobs and failures.
   - Show the count on the Dock badge (`app.setBadgeCount`).
3. **Reset stale "running" on boot (Emdash).** After a crash nothing is running. For jobs: mark local jobs `interrupted` (offer retry), and **re-poll remote jobs** by their stored provider id.
4. **The job record is a row, not a promise (Vibe Kanban):** `id, sessionId, kind, resourceClass, status, progress, stage, providerRequestId?, input, outFiles, error, attempts, createdAt/startedAt/endedAt`.
5. **Non-blocking enqueue + completion injection (artokun comfyui-mcp, Higgsfield `jobs_wait <= 15s`):**
   - A tool returns `jobId` immediately. The session waits, and job completion emits an event that resumes the agent turn with a summary (our spec decision).
   - Never let the agent poll in a loop. Offer at most a bounded `job_wait`.
6. **Escalating cancel (artokun):** abort signal, then kill-tree, then verify, then report "wedged". We already have `kill-tree.ts`. For remote jobs use the provider cancel, and note that fal's 202 means it may still complete and bill.
7. **Cost gate before paid calls (artokun `check_runtime`, Higgsfield `estimate_*`/`max_credits`).** The paid-tier pack declares `estimateCost()`. The harness asks or applies a session budget before `risk: network` spend.
8. **Reference resolution rules (Creative Flow):** `@element` resolves to exact ids. On an ambiguous match, ask. Never invent an asset. Assert the reference count.
9. **Queued prompts per session (Cascade, Nimbalyst):** let the user type the next message while the session is busy waiting for a job.
10. **Download-on-complete:** copy every provider output into `sessions/<id>/outputs/` at once, because URLs expire (fal, Seedance 24 h).
11. **Social publish as a two-phase job:** upload/container, then a poll that is not tied to the agent turn, then publish. Persist the resumable session URI / container id. Respect the IG 1/min polling advice and the daily post caps.

## 5. Patterns to avoid

- **Webhooks in a desktop app:** there is no public URL, and a relay sends user data to a third party (breaks spec 046's "no third-party data until paid packs"). Poll or use SSE.
- **Agent-side polling loops:** they burn turns and tokens (Creative Flow and Higgsfield both say so).
- **`os.cpus().length` for sizing:** Node docs say to use `os.availableParallelism()`.
- **Sync `safeStorage`:** removed in Electron 46. Linux `basic_text` is plaintext-equivalent, so warn the user.
- **A detached daemon that owns processes (Orca)** is powerful but heavy. Our jobs are short (minutes), so an in-process queue plus restart recovery is enough for v1.
- **Redis/Postgres-backed queues** in a single-user desktop app.
- **Copying code** from Remotion, n8n, opcode or claudecodeui (licences).

---

## 6. Candidate libraries (Electron/Node)

| Library | Licence | Fit | Notes |
|---|---|---|---|
| **p-queue** (sindresorhus) | MIT | in-memory lanes | concurrency, priority, `setPriority(id)`, pause/start, `onIdle`, rate limit (`intervalCap`), events, timeout. **Pure ESM** (fine with electron-vite main if bundled) [README](https://github.com/sindresorhus/p-queue) |
| p-limit | MIT | simplest limiter | no priority or events |
| fastq (mcollina) | ISC | tiny in-memory | ISC is MIT-equivalent |
| **liteque** (karakeep-app) | MIT | SQLite-persisted, Zod-typed jobs | `SqliteQueue` + `Runner{concurrency, pollIntervalMs, timeoutSecs, validator}`, `numRetries`. Small (80★); check its SQLite driver (better-sqlite3 needs a native rebuild for Electron) **[unverified driver]** [repo](https://github.com/karakeep-app/liteque) |
| better-queue | MIT | persisted store, batching, retry | last push 2024-06, stale |
| bottleneck | MIT | rate limiting (per-provider RPS) | last push 2024-01, stale |
| BullMQ | MIT | **needs Redis** (or Dragonfly) | not for a desktop app |
| graphile-worker | MIT | **needs PostgreSQL** | no (PGLite like Nimbalyst is possible but heavy) |
| Piscina | MIT | worker-thread pool for CPU-bound JS | not needed: our heavy work is child processes (Chrome, ffmpeg) |
| execa | MIT | child process management | optional; we already have kill-tree |

**Recommendation:** keep the pure-logic queue we already have (`src/main/render/queue.ts`, one job at a time). Generalise it into a `JobQueue` with **lanes per resource class**, using p-queue per lane or a hand-rolled version (~100 lines, no dependency), and persist job rows as JSON/NDJSON beside sessions (matches the spec's file-based data). Only adopt liteque if a SQLite store arrives anyway.

### Sizing workers to the device
- **CPU:** `os.availableParallelism()` (not `os.cpus().length`). [Node os](https://nodejs.org/api/os.html)
- **RAM:** `os.totalmem()` / `os.freemem()`. Each HyperFrames render worker is about 256 MB of Chrome, and HyperFrames already picks `--workers auto` itself (fixture: 16 cores, 5 workers).
- **GPU:** `app.getGPUInfo('basic')` gives the vendor and device id. `getGPUFeatureStatus()` works only after `gpu-info-update`. Neither gives VRAM, so a future local-diffusion lane must probe through its runtime, the way ComfyUI's `/system_stats` reports VRAM. [Electron app](https://www.electronjs.org/docs/latest/api/app)
- **Suggested lanes (a design proposal, not sourced):**

  | Lane | Concurrency | Why |
  |---|---|---|
  | `render` (Chrome/ffmpeg) | 1 | HyperFrames already parallelises inside a render with `--workers auto`, and Remotion's default is "half the threads, cap 8", so running two renders at once just competes |
  | `cpu-light` (still, logo, TTS) | `clamp(floor(availableParallelism/4), 1, 3)`, lowered when `freemem < 2 GB` | |
  | `gpu` (future local models) | 1 | |
  | `remote:<provider>` | 2-4, rate-limited per provider | mostly waiting on the network; respect provider caps |

  Store overrides in Settings.

---

## 7. Open design decisions

1. **Job persistence across restart:**
   - Local renders: in memory only, marked `interrupted` on boot (Emdash-style)?
   - Remote/paid jobs: must persist the provider id so they can be re-polled (money was spent).
   - Proposal: persist all job rows, and resume only the remote ones.
2. **Lane model:** one global queue with one concurrency, or lanes per resource class (proposed above)? How should the queue sheet show "waiting for render lane"?
3. **Resume semantics:** when a job finishes and the session's tab is closed or the app is unfocused, do we resume the agent turn automatically (spends tokens) or mark the session `needs-you` and resume on open? n8n's 65 s in-memory threshold suggests: short jobs block the turn inline, long jobs end the turn and a completion event starts a new turn.
4. **Concurrent turns:** how many Claude CLI turns may run at once across sessions (separate from the media job lanes)?
5. **Notification policy:** which events give an OS ping (job failed, long job done while unfocused) versus unread-only? Do we need a Dock badge count?
6. **Status vocabulary:** adopt `working | waiting-job | needs-you | done-unseen | failed | idle` for sessions and `queued | running | done | failed | cancelled | interrupted` for jobs?
7. **Queued user messages** while a session waits (Cascade-style): in scope for 046 or later?
8. **Provider adapter port** for paid packs: `submit → {providerRequestId}`, `poll(id)`, `cancel(id)`, `estimateCost(input)`, `download(result)`. Use SSE when available (fal) or polling with backoff. No webhooks.
9. **Key storage:** `safeStorage` async API from day one. On Linux `basic_text`, refuse to store keys or warn the user?
10. **Social automation:**
    - The user brings their own Google OAuth client (as anwerj does), or the app ships one, which brings Google verification and quota.
    - The Instagram public-URL requirement implies either resumable upload (Facebook Login for Business) or a hosting step. Both are architecture-level choices for the automation tier.
11. **ComfyUI core is GPL-3.0** (GitHub licence API, comfyanonymous/ComfyUI). It may only run as a separately downloaded process talking over HTTP/WS, never linked, and needs the licence-accept dialog (spec 046).
12. **Brand kit** stays guidance data (spec). Higgsfield's `ads_studio_create_brand` and `elements_*` show vendors model brand and elements as separate first-class objects. Do we mirror that split (brand kit vs element library), or let a brand kit reference elements (logo = element id)?
