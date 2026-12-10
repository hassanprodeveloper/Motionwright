VERDICT: PASS (after fixes, 2026-12-11) — originally FAIL; see Resolution below.

Branch `feat/agentic-harness`. `pnpm check` green (270 files passed, 7 skipped; 1320 tests passed, 10 skipped). `pnpm build` green. No `*.pending.test.*` files remain. No `any`, no electron/node imports in renderer, no `@ts-ignore`. Search eval gate on (`SEARCH_EVAL_TARGET = 0.9`, `src/main/tools/eval/run-eval.ts`, asserted in `search-eval.test.ts`).

Method note: AC ids are NOT unique across specs (`AC-37` appears in 047, 050, 049, ... tests). An id grep says nothing. Coverage below was checked per spec against test titles in the owning folders and against code. 053 tests do not carry AC ids at all; I matched them by behaviour (titles in `src/main/{outputs,elements,assets,media}` and renderer `lib/*`) and found every 053 AC has a substantive test. No test file lacks `expect`.

## 046 umbrella
- AC "Every child spec is done": NOT MET. Frontmatter `status:` is `draft` in 047, 048, 049, 050, 052, 053 (only 051 is `done`); 046 itself is `approved`.
- AC "scenario evals pass on the fake engine": NOT MET. BUILD-PLAN Phase 2 step 3 lists video, image, logo, brand kit, research, auto-resume, delete/restore, chat-after-cancel/lost. Only `src/main/harness/compose/harness.e2e.test.ts` (5 tests: send, resume, cancel, lost session, delete) and `harness-jobs.e2e.test.ts` (3: waited render, video output, delete cancels jobs) exist. No image, logo, brand-kit or research scenario on the fake engine.
- AC "make me a thumbnail ... exported PNG in one session": NOT MET in `pnpm check`. Only `src/main/tools/packs/image-design/pipeline.real.test.ts` covers it, and it is `describe.skipIf(!REAL)`, so it is skipped here. Same for the other `*.real.test.ts` (video, logo, verify measure, claude adapter).
- AC "No pending tests, pnpm check green", search eval >= 90%: met.

## 047 engine and turns
- No unmet AC found. All 43 have tests in `src/main/{engine,harness,boot}`, `src/main/ipc/harness`. AC-10 is `runEngineContract` in `src/main/engine/contract-suite.ts` (titled AC-10), run from `fake.test.ts` and `claude-cli/adapter-session.test.ts`.
- Spec status still `draft`.

## 048 tool platform
- No unmet AC found (tests in `src/main/tools/{catalog,discovery,mcp,eval}`). Status `draft`.

## 049 job queue
- Tasks 16 and 17 (Phase 2 wiring, `specs/features/049-job-queue.md` lines 114-115) are `[ ]` but ARE implemented: `src/main/harness/compose/index.ts` (recover, shutdown), `compose/jobs.ts:32` (`queue.onChange -> bus.jobChanged`), `compose/handlers.ts:58` (`jobsHandlers`). Tick them. Status `draft`.

## 050 sessions, shell, chat
- No unmet AC found; AC-16/17/19/22/29/30/31 are covered in `src/main/boot`, `harness/events.test.ts`, `ipc/harness/register.test.ts` (outside the folders I first scoped). Weak spot: `ipc/harness/handlers/{app,chat,jobs,sessions,engine}.ts` have no direct handler test (only `register.test.ts`/`compose.test.ts`; `brand`, `elements`, `outputs`, `tools` do). Status `draft`.

## 051 creative packs
- No unmet AC found. Status `done`.

## 052 support packs
- 36 of 36 AC boxes are `[ ]` (`specs/features/052-support-packs.md` lines 24-47 and the research block), though tests exist (for example `AC-25` in `research/search-web.test.ts:53`). Spec was never ticked or marked done. Phase 2 deps are wired (`harness/compose/packs.ts`: `openCard`, `newId`, `isEnabled`, `userTexts`, searcher, fetcher), so the `notImplemented(...)` defaults in `packs/research/ports.ts:33-36`, `packs/studio/deps.ts:18-20`, `packs/audio/ports.ts` are dead defaults.

## 053 outputs, elements, assets
- No unmet AC found. Status `draft`.

## Drift
1. File size rule (< 150 lines, non-test): `src/main/harness/compose/assets.ts` 161, `src/main/tools/mcp/server.ts` 151, `src/main/tools/packs/audio/live/synth-music.ts` 150.
2. Spec statuses and ticks stale (see above): 047-050, 052, 053 `draft`; 052 and 049 unticked.
3. `CLAUDE.md` says "Harness rewrite in progress ... `*.pending.test.ts` = contract tests not built yet". No pending tests remain; update when merged. `docs/BUILD-PLAN.md` line 3 still says "Status: contract phase"; Phase 2 is wired.
4. `docs/BUILD-PLAN.md` mentions `contract-core.ts` (line 126) and lists W3 tasks 16-17 as Phase 2 todo; the old file is gone.
5. `vitest.config.ts` still carries the `*.pending` split and `package.json` `test:pending`; harmless but dead.
6. No unreferenced source files found (basename import scan, 543 non-test files). `src/main/claude/**` and `src/shared/claude*.ts` are kept deliberately and still imported (setup, diagnostics, renderer settings).
7. Also untracked: `.claude/worktrees/` (not ignored).

## Resolution (2026-12-11)
- Scenario evals added on the fake engine over the real MCP server: image (thumbnail → exported PNG in one session), logo, brand kit, research (incl. setting off), audio — `src/main/harness/compose/evals/`.
- Direct IPC handler tests for app, chat, jobs, sessions, engine — `src/main/ipc/harness/handlers/*.test.ts`.
- Files over 150 lines split; specs 046–053 ticked and `status: done`; CLAUDE.md and BUILD-PLAN updated.
- Throwing default pack deps are reachable only from `loadDefaultPacks()`, which only tests call; the app builds real packs in `compose/packs.ts`.
- Gate: `pnpm check` 1370 passed / 10 skipped (opt-in real-program tests); `pnpm build` passes.
