# Contributing to Motionwright

Thanks for helping. This is a small project with a few firm rules; they keep the code easy to read and the licences clean.

## Set up

You need Node.js 22 or newer and pnpm.

```bash
pnpm install
pnpm dev       # run the app
pnpm check     # typecheck + lint + test: run it before every commit
pnpm build     # compile check
```

Notes from experience:

- `pnpm check` runs about 1,500 tests; a few that start processes can time out when the machine is busy. Re-run them alone before assuming a real failure.
- Packaging is not part of the contributor workflow. Installers are built and released only by the manually dispatched `package.yml` workflow; no script builds an installer, signs or publishes, and a test enforces this (`scripts/no-artifacts.test.mjs`). Release work is the owner's, see `docs/RELEASE-CHECKLIST.md`.

## How work is planned: specs first

The project uses Spec-Driven Development (`specs/README.md`):

1. Write or pick a spec in `specs/features/NNN-name.md` (template in `specs/_templates/`), one vertical slice each: screen, logic, IPC, data.
2. Get it approved.
3. Write tests first, then the code, one atomic commit per task.
4. Run `pnpm check`, then mark the spec done.

Read `CLAUDE.md` for the folder map and the IPC convention (a channel starts in `src/shared/ipc/contract.ts` with Zod schemas, then a handler in `src/main/ipc/handlers/`). Domain words are in `docs/GLOSSARY.md`; past decisions are in `docs/decisions/`.

## Code rules

- TypeScript strict, no `any`. Zod schemas are the types.
- One responsibility per file, under 150 lines.
- The renderer never uses Electron or Node APIs; it calls `invoke()`.
- Do not change the Electron security flags in `src/main/window.ts` without a decision document.
- Do not hand-edit generated files: `src/astryx-themes.ts`, `src/themes/*/motionwright.*`, `pnpm-lock.yaml`.
- UI uses the Astryx design system; read `docs/UI-ASTRYX.md` and use `pnpm exec astryx component <Name>` instead of guessing props.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/): `feat(scope): ...`, `fix(scope): ...`, `docs: ...`, `test: ...`, `refactor: ...`, `chore: ...`. Keep the build working at every commit.

## Reuse before you build

Before designing a feature, look for an open-source project that already does it (ADR 0018). Use it whole or adapt parts when its licence allows, and record what you found, its licence and your choice in the spec under `## Prior art`. Build from scratch only when nothing usable exists. Credit what you borrow in `docs/THIRD-PARTY.md` and `NOTICE`.

## Licence rules for dependencies

The app is Apache-2.0 (ADR 0019). Permissive licences (MIT, Apache-2.0, BSD, ISC) may be bundled. GPL and AGPL code must never be linked or bundled; a GPL program can only be a separate program the user downloads and the app runs as a subprocess (ADR 0015, 0017). Non-commercial and source-available licences are not shipped.

After changing production dependencies run:

```bash
node scripts/notices.mjs   # rewrites docs/THIRD-PARTY.md tables and the generated part of NOTICE
```

A test fails if the lockfile and those files disagree, or if a licence is unknown or on the deny list.

## Proposing a module

New capabilities (a renderer, a voice, a scraper) are modules behind a port and an adapter (ADR 0003). A proposal needs: the upstream project and licence (SPDX), the pinned version and checksums, how it is delivered (bundled or downloaded), a health check, and its row in `docs/THIRD-PARTY.md`. A module with an unclear licence waits for the owner.

## Reporting bugs and security problems

Security problems are reported privately, never in a public issue; see `SECURITY.md`.

Use the bug template. In the app, Settings has "Copy diagnostics"; paste that text. It leaves out files, titles, prompts and chats, but read it before posting.

## Conduct

See `CODE_OF_CONDUCT.md`. Be kind and assume good faith.
