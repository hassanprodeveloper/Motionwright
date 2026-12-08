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

| ID         | Feature | Status |
| ---------- | ------- | ------ |
| _none yet_ |         |        |
