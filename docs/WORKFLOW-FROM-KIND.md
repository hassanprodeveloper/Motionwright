# Workflow borrowed from Kine (agents, tokens, parallelism)

Source: `~/Projects/kine` (AGENTS.md, `.claude/agents|skills`, `docs/process/*`, `scripts/plan-run.sh`, `task-gate.sh`, `token-report.py`). Read-only reference; not modified. (Note: the app is named "Kine", repo dir `kine`.)

## Roles

| Role                                                                                                                                       | Model                                             | Job                                                                        |
| ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- | -------------------------------------------------------------------------- |
| Orchestrator                                                                                                                               | a script (`plan-run.sh`) or a short fresh session | dispatch, integrate, rule on questions. Never builds.                      |
| Builder                                                                                                                                    | Sonnet                                            | ONE task card, ONE commit, asks questions before code, never spawns agents |
| Reviewer                                                                                                                                   | Sonnet                                            | diff + card only, read-only, writes verification file, PASS/FAIL           |
| Verifier                                                                                                                                   | Opus                                              | once per slice: re-runs all gates, every acceptance line, drift            |
| Researcher                                                                                                                                 | Sonnet                                            | only agent with web access; official docs only, cites URL + date           |
| Planner                                                                                                                                    | Opus                                              | writes slice plans only                                                    |
| Project default model is Sonnet; Opus only for verifier/planner/rulings. Agent definitions fix model + minimal tools + first-action skill. |

## Delegation

- Plan = directory: README (slices/order), CONVENTIONS (rules for every task, <8 KB), LEDGER (status table only), DECISIONS (append-only), OPEN (questions + defaults), `tasks/<ID>.md` (one ~3 KB card per task).
- A builder reads: its card + CONVENTIONS + files the card cites. Nothing else (no plan history, no archives).
- Headless runs: `claude -p --agent <name> --max-turns N --permission-mode dontAsk --allowedTools ... --strict-mcp-config --output-format json`; fix a failure by `--resume <session>` the SAME builder (cache stays warm), max 3 attempts, then BLOCKED.
- Pass file paths in, take <=100-word reports out; details live in files (report files, `out/gate/<ID>/`).
- Question protocol: classify A sourced / B ruling (parent decides, record cost-if-wrong) / C external fact (researcher) / D human (batch once with AskUserQuestion). Record answer in the plan BEFORE acting; builders return `NEEDS_CONTEXT` rather than guess.

## Parallelism / conflict avoidance

- Each task: own git worktree `.worktrees/<id>`, branch `task/<id>`, cut from the slice branch; delete worktree right after merge.
- Tasks in one wave have DISJOINT "Owns" files; shared contracts (types, Zod schemas, DB schema) land in an earlier wave; only one DB-schema owner per wave.
- Hot files (package.json, lockfile, root configs, CI) belong to the parent: a "wave-prep commit" adds deps; builders never run `pnpm add`.
- Max 3 parallel builders. Integrate one at a time in plan order: rebase -> `--ff-only` merge -> verify. Rebase conflict = plan's ownership was wrong.
- Isolate runs: per-worktree user-data dir, no fixed ports; never `pkill` by name.
- Parallel only for genuinely independent chains; serial work stays in one session.

## Review gates

1. Builder runs the gate script green before committing (deterministic; prints <=20 lines, full logs to disk).
2. Parent re-runs the same script (zero model tokens) instead of an LLM re-running checks.
3. Sonnet reviewer on the diff (full checklist only for data-model/IPC/security).
4. Opus verifier per slice + human sign-off for visuals.
   "Done" claims must quote command + output; skipped steps reported "not run"; code claims cite `path:line`.

## Commit / check rules

- One Conventional Commit per task, stage only own files; commit-msg hook validates format and blocks AI attribution (`.githooks`, `git config core.hooksPath .githooks`).
- Push only when the human asks; deny `rm -rf`, force push; ask on `git push`, `reset --hard`.
- Ideas outside the task go to an Open-items list; the task continues as written.
- Spec wrong/blocking -> spec-change step first, then code. Drift test: a reviewer reading only the spec could predict what was built.

## Context / token rules (measured: orchestrator ate 56% of tokens by growing to 500k context)

- Every turn re-sends all history: keep sessions short and FRESH; `/clear` per slice/task; `/autocompact 150k`; target orchestrator <60k.
- Builder budget: grep -n then read ~80-line ranges, read once, whole file only if <150 lines, pipe long output to file + tail/grep, batch independent reads, <40 turns (BLOCKED at 60, hard `--max-turns 80`).
- Split big docs into cards; archive finished material and deny Read on it in settings.
- CLAUDE.md/AGENTS.md <80-200 lines; long how-tos in skills (progressive disclosure); hard rules in hooks/scripts, not prose.
- Do not switch model/effort mid-session (drops prompt cache). Use subagents for noisy/wide searches.
- One card per builder session (orientation ~20k vs chains re-sending reads). Avoid micro-splitting rows.
- Measure: `scripts/token-report.py` reads `~/.claude/projects/<slug>` transcripts per role. Target ~2.5-5M input tokens per task vs 15-20M before.

## Copied here

`.claude/agents/mw-builder.md`, `mw-reviewer.md`, `mw-verifier.md`, `mw-researcher.md` (adapted: `pnpm check`, spec/IPC/Astryx rules). Not copied (Kine-specific): plan-run.sh, task-gate.sh, guard.sh, kine-* skills, apple-design/native-feel.
Worth porting later: `plan-run.sh` (script orchestrator), `token-report.py`, `.githooks/commit-msg`.
