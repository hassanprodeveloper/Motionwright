VERDICT: CHANGES REQUIRED (reviewer) → resolved: B1 fixed by W2; per the reviewer no further round is needed for that fix.

Resolution (lead, 2026-12-11): B1 fixed (`loadSession` returns `Session | undefined` in W2; deleted session → error outcome / trackJob no-op, with tests). Minors m1–m16 also applied. Gate after fixes: typecheck 0, lint clean, 2087 tests pass; pending 855 fail (852 NotImplementedError, 3 stub-precedes-assertion), 0 pass.

One cross-workstream signature mismatch is left (B1, a one-line type change in W2). Once it is fixed, the contracts are ready for Phase 0 and Phase 1. No further review round is needed for that fix alone. Everything else below is a minor for the builders.

# Contract review: harness workstreams W1–W7 (final, round 2)

Reviewed at `43e0584` on `feat/agentic-harness`. Sources of truth: `docs/BUILD-PLAN.md`, including "Kernel v2", "Review round 1/2: lead decisions", "Chat context continuity", "Sub-agent hooks" and "Phase 0". Also PRD R1–R9, ADRs 0020–0024 and specs 046–053.

## Gate (run by the reviewer)

| Check | Result |
|---|---|
| `pnpm typecheck` | 0 errors |
| `pnpm lint` | clean |
| `pnpm exec vitest run` | 2082 passed, 23 skipped |
| `pnpm test:pending` | 175 files. 851 tests fail, all with `NotImplementedError` or with an assertion reached after a stub. No import, syntax or reference errors. 5 tests pass (see m9). |

- **AC → test traceability.** Every AC in specs 047–053 has a test named after it. Two exceptions, both covered:
  - 047 AC-10 lives in the shared `engine/contract-suite.ts`, which both adapters run.
  - 050 AC-8/AC-9 are covered by the already-passing `sessions/store.test.ts:73,95`, but those tests are not named after the ACs (m8).
- **Phase 0 import graph.** No new (harness) file imports an old file that Phase 0 deletes. The only import of an old file is `components/shell/BottomBar.tsx` → `lib/nav-view.ts`, which Phase 0 keeps.
- **Module ids.** Every module id that packs require (`browser`, `ffmpeg`, `ffprobe`, `hyperframes`, `speech-runtime`, `kokoro-voices`) exists in `src/main/modules/manifests/`.

## Round-1 and round-2 blockers: verified resolved

- **Status/unread has one owner (W1).** W4 has no `report`/`nextStatus` left. W1 has `end-status.ts` and auto-resume with AC-19..21, 31 and 37. The boot reset stays in W4 (050 AC-16).
- **Job tracking.** W2 `createJobTracker` in `tools/mcp/track-job.ts` uses the function form of `updateState`. W3 `jobsHandlers({ queue, afterRetry })`. Tests:
  - `jobs/ipc.pending.test.ts:13,60` covers the hook getting the new waited job, and a throwing hook being logged while the retry still returns.
  - Retry refusals `session-deleted` and `already-retried` are in `queue-retry.pending.test.ts:85,94`.
  - The 10 s grace is in `queue-grace.pending.test.ts`.
- **Lost state updates.** `StatePatch` (object or function) is in `tools/types.ts:38`. `SessionStore.update` takes a function under a per-session lock. Tests: `store.test.ts:95` (parallel add and remove both survive), `state-access.pending.test.ts:25`, and W1 `auto-resume-boot.pending.test.ts:73`.
- **Missing session is a no-op.** Covered by W1 AC-42 (`auto-resume-boot.pending.test.ts:85`, `runner-status.pending.test.ts:58`).
- **Boot order** (wipe → recover → bootHarness → startAutoResume) is documented in `boot/index.ts:8` and 050 P2-2. Auto-resume subscribes after recover. Interrupted jobs set needs-you without a resume. `stop()` runs before shutdown (AC-37).
- **Tool labels have one source.** `harness/turn/tool-label.ts` is now a thin adapter over W2's `@shared/tools/labels`. This was the carried-over blocker.
- **Destinations have one registry.** `src/shared/design-targets*.ts` with `verified`. `studio-destinations*` is gone. W6 `platform-rules-data.ts` is a `Record<TargetId, …>` and contains no stale ids in code, tests or specs.
- **Brand kits.**
  - `restoreKit(dataDir, outputs) → (output)` matches W7 `OutputService.restoreKit`.
  - `brandSummary`/`brandVoice(dataDir) → (kitId)` match W1 `TurnDeps` and W6 `AudioToolDeps`.
  - `brand:delete` → `Trash.put(kind 'brand-kit')`.
  - `resetVerifyBudgets` has the same name in W5 and W1.
- **Rollback.** Tools get `Omit<OutputStore,'rollback'>`. Rollback goes only through W7's OutputService. `Output.lastVersion` is in the kernel.
- **Trash.** The kernel `Trash.onRestore` is implemented by W7's `TrashStore` (kinds include `session` and `brand-kit`). `registerSessionRestore` exists. W4 delete order is covered by 050 AC-6.
- **IPC.**
  - `chat:open` returns `max(saved, bus.currentSeq)` (050 AC-23).
  - `composeHandlers` checks at runtime for missing, duplicate and unknown channels (`register.pending.test.ts:76-91`).
  - Phase 0 drops the old `app:getInfo`/`settings:get`.
  - The harness contract files have no duplicate channels among themselves.
- **Settings.** `AppSettings.voicePackSkipped` and the `turns.maxConcurrent` 1..8 snapshot `current()` are in place. The research switch has one id: setting `research` = `settings.research.enabled`, read by W2 availability and by W6 at call time.
- **Mentions.** `mentionCounts` replaces `mentionedIds` in both W4 and W7. The mention picker uses Astryx `ChatComposerInput` triggers, with prior art recorded (053 "Prior art").
- **W7 items.** The WAV header parser (`elements/wav.ts`) and the ffmpeg video thumbnail (`outputs/thumbnail.ts`) both have tests.
- **Deletions.** No Phase 1 task deletes old code outside its own new folders. W7 P1-19 removes old hosts inside `src/main/media`, which W7 owns. Phase 0 deletes everything else, and builders port from `git show main:<path>`.

## Chat context continuity (user requirement): no context-loss path found

- The new engine session id is saved before the first run (AC-38, `runner-context.pending.test.ts:8,28`). A cancelled or crashed first turn is resumed. A CLI that never stored the session returns "No conversation found", which is classified as `session-lost` (`failure.pending.test.ts:6`) and rebuilt.
- Every turn kind resumes the saved id (AC-39): queue/inbox, interrupt, retry, auto-resume, and answers and plan decisions through `send`. Tests: `runner-midturn.pending.test.ts:21,39,95` and `runner-status.pending.test.ts:34`.
- A lost session is rebuilt once under a new saved id, with the transcript and the same system-prompt bytes. If it is lost again, the turn fails, and the next turn rebuilds again (AC-22).
- An engine without resume gets the transcript on every turn (AC-40). One turn runs per session (AC-41). Bearings are re-sent on every turn.
- There is no turn kind that starts a fresh engine session. See m3 for one residual risk about how much history a rebuild keeps.

## Blockers

### B1 (W2, with W4): `loadSession` signature mismatch across the W2/W4 seam
- **Where:**
  - W4 `src/main/sessions/state-access.ts:12` declares `loadSession: (id) => Promise<Session | undefined>`. That is correct: a deleted session returns `undefined`, per the round-2 decision "missing session = no-op".
  - W2 declares `loadSession: (id) => Promise<Session>` in `src/main/tools/mcp/tool-context.ts:11`, `src/main/tools/mcp/track-job.ts:8`, `src/main/tools/mcp/server.ts:18` and (via that type) `platform.ts:19`.
- **Why it blocks:**
  - Wiring W4's `SessionAccess` into W2's `createContextFactory` or `createToolPlatform` in Phase 2 fails typecheck (`Promise<Session | undefined>` is not assignable to `Promise<Session>`).
  - The W2 builder will also not handle a deleted session (a tool call or `trackJob` racing a session delete), which goes against the round-2 lead decision.
- **Fix (W2):**
  - Widen the three dep types to `Promise<Session | undefined>`, or type them as `SessionAccess['loadSession']`.
  - State in spec 048 (AC-39/AC-41) that an unknown session gives an `error` outcome from dispatch, and that `trackJob` is a no-op for it.
  - Add one test each in `tool-context.pending.test.ts` and `track-job.pending.test.ts`.

## Minors (do not block; for the builders)

### W1 (047)
- **m1** `harness/turn/runner-status.pending.test.ts:55` (AC-35 "rejects when nothing failed") uses a bare `rejects.toThrow()`, which a half-built runner whose `retry` still throws `NotImplementedError` would satisfy. Assert the specific error. Also add the "rejects while a turn runs" case from the AC.
- **m2** `runner-context.pending.test.ts:54` (AC-22 rebuild) does not assert that the transcript excludes the current prompt (`'continue'`), so the message could reach the engine twice. AC-40's test does assert this (`:88`); add the same line here.
- **m3** `transcript.ts` sets `TRANSCRIPT_MAX` to 24 000 characters, about 6k tokens.
  - **Risk:** a lost session in a long chat is rebuilt from only the newest turns. Bearings keep brief, plan, notes and kit, but discussion detail is dropped.
  - **When it happens:** rarely, because a lost session needs the CLI's local store to be gone.
  - **Suggestion:** raise the cap to about 60–80k characters (Claude's window is far larger), or derive it from engine capabilities. The test pins 24 000 (`transcript.pending.test.ts:14`), so change both together.
- **m4** AC-35 retry re-sends the last user prompt into the same engine session. If the failed turn had already delivered it, the engine sees it twice. Either say in the AC that this is accepted, or prefix the retry with a short "Retrying your last message" note.

### W2 (048)
- **m5** `tools/mcp/server.ts:10` documents the URL as `/mcp/<turnId>`. But `server-auth.pending.test.ts:14-15,45-47` opens the same `turn-1` several times and expects different URLs. Change the doc to `/mcp/<random id>`.
- **m6** `eval/cases.pending.test.ts:45-50` checks that the expected tools exist with the right `core` flag. It does not check that the real packs declare no other core tools, or no tools beyond `EXPECTED_TOOLS`. Assert set equality of `core()` across `loadDefaultPacks()` with discovery + `EXPECTED_CORE_TOOLS` (9 tools).
- **m7** `tool-context.pending.test.ts:84` has "sessionId is forced" in its title but never checks it: the fake `enqueue` (`:28`) does not record the spec. Record it and assert `spec.sessionId === s.id`.

### W4 (050)
- **m8** AC-8/AC-9 are implemented and tested in `sessions/store.test.ts:73,95`, but the test names do not carry the AC ids. Rename the tests so traceability is mechanical.

### All workstreams
- **m9** Five pending tests already pass against the stubs because they check only schemas or fixtures:
  - `eval/cases.pending.test.ts` (3 tests)
  - `transcript.pending.test.ts:14`
  - `shared/assets/attachments.pending.test.ts` (1 test)

  Move those `it`s into `*.test.ts` files so they gate `pnpm check` now and the pending suite stays red-only.
- **m10** `boot/app-settings.pending.test.ts:37-38` use the same bare `rejects.toThrow()` pattern as m1. Assert the validation error.

### Docs hygiene (lead, or the Phase 0 builder)
- **m11** The ownership table in `docs/BUILD-PLAN.md:33-41` still omits files that round 1 assigned. Fold them into the table so builders read one source:
  - W5's `src/shared/{brand-kit,brand-voice,design-targets,design-targets-still,design-targets-video,verify}.ts`.
  - W7's `src/main/assets/**`, `src/shared/assets/**`, `src/main/media/**` and renderer `lib/{gallery,library,mentions,storage}/**`.
  - W4's Setup/Settings pages.
  - The handler file per workstream.
- **m12** `CLAUDE.md` "IPC convention" and "Folder map" still name `src/shared/ipc/contract.ts` and `src/main/ipc/handlers/<domain>.ts`. Phase 0 step 3 should update them to the harness layout: `ipc/harness/contract-<domain>.ts` and `ipc/harness/handlers/<domain>.ts` composed by `composeHandlers`.
- **m13** `docs/PRD.md:18` says the sidebar is "newest first". The lead decision is to sort by `updatedAt` (last activity). Update the PRD.
- **m14** `docs/GLOSSARY.md:14` says "named `<pack>_<verb>`". The rule is now: prefix = the pack id up to its first hyphen (`image_`, `brand_`).
- **m15** Some ADRs still read as if they apply unchanged:
  - ADR 0012 still mentions a per-generation research toggle and results in the generation folder.
  - ADR 0013 still describes two separate libraries.

  Mark them "Amended by 0023/0024" in their status lines and in `docs/decisions/README.md`, with one line each on what changed (global switch only; one element library).
- **m16** `docs/HARNESS-ARCHITECTURE.md:48` says "Extend `src/main/render/queue.ts` into lanes". Phase 0 deletes that file and W3 ports from `git show main:`. Reword the line.

## Build order constraints

1. **Phase 0 runs alone, before Phase 1.** It deletes old code, swaps the contract and preload, builds `registerHarnessIpc` plus the not-built filler, adds the legacy wipe and updates CLAUDE.md. Everything else depends on it.
2. **Phase 1 can then run in parallel.** All cross-workstream dependencies go through kernel ports or injected deps, and the tests use fakes, so no workstream waits on another's implementation.
3. **Shared seams to keep stable during Phase 1** (renaming any of these requires telling the consumer):
   - W4 `SessionStore` and `SessionAccess` → used by W1 and W2.
   - W2 `@shared/tools/labels` → used by W1.
   - W5 `brandSummary`, `brandVoice`, `restoreKit`, `resetVerifyBudgets` → used by W1, W6 and W7.
   - W7 `createTurnInputResolver` → used by W1.
   - W7 `TrashStore` → used by W4 and W5.
   - W2 `createJobTracker` → used by W3 through `afterRetry`.
4. **Phase 2 (integration, one builder)** wires the real implementations in `src/main/index.ts`:
   - the boot order;
   - `queue.onChange → bus.jobChanged`;
   - `afterRetry = (j) => trackJob(j.sessionId, j)`;
   - `registerSessionRestore` and `onRestore('brand-kit')`;
   - the requirement probes, with `research` mapped to `settings.research.enabled`;
   - and then turns on the ≥ 90 % search-eval gate. Pack owners tune their own manifests; W2 edits only the eval cases.
