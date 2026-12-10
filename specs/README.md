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

| ID  | Feature                                               | Status      |
| --- | ----------------------------------------------------- | ----------- |
| 001 | Claude readiness                                      | done        |
| 002 | Tool setup                                            | done        |
| 003 | Start and chat                                        | done        |
| 004 | Build and watch                                       | done        |
| 005 | Edits and versions                                    | done        |
| 006 | Gallery                                               | done        |
| 007 | Quality guardrails and styles                         | done        |
| 008 | Voice, captions and music                             | done        |
| 009 | Images, sliders and PDF posts                         | done        |
| 010 | Brand kits                                            | done        |
| 011 | Web research                                          | done        |
| 012 | AI-assisted brand kit                                 | done        |
| 013 | Destination presets                                   | done        |
| 014 | Design brief                                          | done        |
| 015 | Collections                                           | done        |
| 016 | Storage and data control                              | done        |
| 017 | Platform assistants                                   | done        |
| 018 | Release preparation                                   | done        |
| 019 | App shell polish                                      | done        |
| 020 | Home dashboard                                        | done        |
| 021 | Natural voiceover                                     | done        |
| 022 | Modal layout                                          | done        |
| 023 | Chat experience                                       | done        |
| 024 | Harness behaviour                                     | done        |
| 025 | Chat live activity and queue                          | done        |
| 026 | Attachments and Reference media                       | done        |
| 027 | Agent questions card                                  | done        |
| 030 | Shell rail and footer                                 | done        |
| 031 | Home landing                                          | done        |
| 032 | Setup polish                                          | done        |
| 033 | Gallery detail two-column layout                      | done        |
| 034 | Storage tree table                                    | done        |
| 035 | Gallery search and sort                               | done        |
| 043 | Chat message polish                                   | done        |
| 044 | Chat layout cleanup                                   | done        |
| 045 | Chat cards and artifact panel                         | done        |
| 046 | Chat parity with the ai-chat template                 | done        |
| 036 | Settings dialog                                       | done        |
| 037 | Activity console                                      | done        |
| 038 | Voice samples and cloning                             | in-progress |
| 041 | Library on the library template, Reference media grid | done        |
| 042 | Voices and Music list views and slide-over picker     | done        |
| 047 | Progressive background voiceover                      | done        |
| 048 | Brand kit session on the main harness                 | in-progress |
| 049 | Brand palette tools and colour discovery              | approved    |
| 050 | Brand kit cards, draft cards and auto-save            | in-progress |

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
