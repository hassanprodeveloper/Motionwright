# Specs (Spec-Driven Development)

Specs are the source of truth. Code follows the spec, never the reverse.

## Workflow (one slice at a time)

1. **Spec** – copy `_templates/feature.md` to `features/NNN-name.md`. Fill goal, user stories, acceptance criteria, IPC contract changes. Status `draft`.
2. **Review** – user approves → status `approved`. No code before this.
3. **Plan** – list vertical-slice tasks in the spec's `Tasks` section (UI → logic → IPC → data).
4. **Build** – tests first (`/tdd`), one atomic Conventional Commit per task. Run `pnpm check` before each commit.
5. **Verify** – tick every acceptance criterion; status `done`. Log the slice to Traject.

## Rules

- One spec = one vertical slice. Keep each under ~150 lines.
- New IPC channel? Update `src/shared/ipc/contract.ts` first (Zod), reference it in the spec.
- Domain terms live in `docs/GLOSSARY.md`; non-obvious decisions in `docs/decisions/`.
- Read only the spec you are working on, plus `CLAUDE.md`. Do not load all specs.

## Index

Earlier specs (001–045) described the generation-based app and were removed on 2026-12-11 (git history keeps them). The harness rewrite starts at 046.

| ID  | Feature | Status |
| --- | ------- | ------ |
| 046 | Creator harness (umbrella) | approved |
| 047 | Engine and turn runner | draft |
| 048 | Tool platform | draft |
| 049 | Job queue and queue sheet | draft |
| 050 | Sessions, tabs, shell and chat UI | draft |
| 051 | Creative packs | draft |
| 052 | Support packs | draft |
| 053 | Outputs, elements and asset pages | draft |

## Skills mapped to the workflow (Matt Pocock, in `.claude/skills/`)

| Stage                   | Skill                                                                           |
| ----------------------- | ------------------------------------------------------------------------------- |
| Stress-test an idea     | `/grill-me`, `/grill-with-docs`                                                 |
| Domain language / ADRs  | `/domain-modeling` (writes `docs/GLOSSARY.md`)                                  |
| Spec from conversation  | `/to-spec` (or fill `_templates/feature.md` by hand)                            |
| Break spec into tickets | `/to-tickets`                                                                   |
| Build                   | `/tdd`, `/implement-spec`, `/implement`                                         |
| Bugs / review / PR      | `/diagnosing-bugs`, `/code-review`, `/pr`                                       |
| Design / research       | `/codebase-design`, `/improve-codebase-architecture`, `/prototype`, `/research` |
| Between sessions        | `/handoff` (short summary instead of carrying a long chat)                      |

First time only: run `/setup-matt-pocock-skills` to choose the issue tracker (GitHub or local markdown) and triage labels.
Pruned from the full pack on purpose (writing/teaching/exercise skills) to keep session context small. Re-add with `npx skills@latest add mattpocock/skills`.
