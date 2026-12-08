# Context management (keeping sessions cheap)

Goal: a fresh session should start with ~1–2k tokens of context, not the whole repo.

1. **`CLAUDE.md` is the only auto-loaded file.** Keep it < 80 lines: folder map, conventions, don't-touch list, commands.
2. **Progressive disclosure.** Details live in `specs/`, `docs/`, and skills. `CLAUDE.md` only points to them.
3. **Small single-responsibility files.** One concern per file; aim < 150 lines. Split before a file grows.
4. **Schemas over prose.** Zod schemas in `src/shared/` are the contract. Read those, not descriptions.
5. **One spec per session.** Start a session with: "Implement `specs/features/NNN-*.md`". Don't load other specs.
6. **Self-verify in one call.** `pnpm check` (typecheck + lint + test). Never paste long logs back; read the tail.
7. **Use subagents for wide searches** so file dumps stay out of the main context.
8. **`/clear` between slices.** State lives in git + specs, not the chat. Commit, then clear.
9. **Well-known libraries only** (React, Zod, Vitest, electron-vite). Avoid niche APIs the model may hallucinate.
