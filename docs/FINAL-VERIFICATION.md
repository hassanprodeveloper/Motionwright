# Final verification (slices 1-18)

Branch `hassanprodeveloper/Development` at `fbb95e6`. Independent verifier run, 2026-12-09. No product code was changed.

## 1. Build and checks: PASS

- `pnpm install --frozen-lockfile`: up to date, lockfile consistent.
- `pnpm check` (typecheck + eslint + vitest): all green. 236 test files passed, 4 skipped; 1573 tests passed, 22 skipped.
- `pnpm build`: succeeded. Renderer main chunk is 3.83 MB (large-chunk warning only, not a failure).

## 2. Drift: PASS with notes

- Specs 001-018: all `status: done`, 0 unticked boxes, every one has a row in `specs/README.md` (the 009 row is mis-aligned in the table, cosmetic only).
- `docs/decisions/README.md` lists all 19 ADR files (0001-0019).
- `docs/THIRD-PARTY.md` covers defuddle, linkedom, robots-parser, node-vibrant, css-tree, yaml, yazl, ajv. **electron-builder (26.18.0, devDependency) is not listed** in THIRD-PARTY.md. It is a build tool and is not shipped inside the app, so this is low severity, but the list the task named is not complete.
- Files over 150 lines under `src/` (excluding tests and generated): `src/shared/ipc/contract.ts` 157, `src/main/modules/service.ts` 160, `src/main/generations/store.ts` 171, `src/main/chat/service.ts` 152, `src/main/versions/store.ts` 192. These break the "< 150 lines" rule in CLAUDE.md.
- `any`: none in non-test source (the only hit is the English word in a comment).
- Raw hex in renderer: `src/renderer/src/lib/brand-view.ts` (default brand-kit colour values, 5 hex) and a `#000000` fallback in `components/ColorField.tsx`. These are user-data defaults for the colour picker, not UI styling. No hex in CSS or styled components.
- `git diff main...HEAD -- src/main/window.ts`: **empty**. `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true` are unchanged.
- The CSP lives in `src/renderer/index.html`. Exact change:
  - before: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:`
  - after: `... img-src 'self' data: app-media:; font-src app-media:; media-src app-media:`
  - Nothing was loosened to `unsafe-eval`, `http:` or `*`. **Defect:** the new `font-src app-media:` replaces the `default-src 'self'` fallback for fonts, so the bundled Figtree fonts are blocked (16 CSP errors in the dev console, `font-src` violation on every `figtree-*.woff2`). The same bundled font files are served from `'self'` in the production build, so they are very likely blocked there too. Effect: the UI silently falls back to a system font. Suggested fix: `font-src 'self' app-media:`.

## 3. Real-app smoke (CDP, fresh user-data dir): PASS

Launched with `--remote-debugging-port=9350 --user-data-dir=<temp>`; the temp dir was deleted from use after the run and only my own processes were killed.

- App starts, onboarding gate ("Claude is ready") then Continue.
- No JS exceptions and no `console.error`. The only console errors are the font CSP violations above.
- All nav pages open without an error boundary: Home, Gallery, Collections, Library, Brand kits, Storage, Setup, Settings. (The nav item is called "Brand kits", not "Brands".)
- New generation dialog lists 9 destinations: YouTube video, YouTube Short, Instagram Reel, Ad, Poster, Instagram post, LinkedIn post, Instagram carousel, LinkedIn document (PDF). It also shows the optional design-brief field.
- Choosing YouTube video and pressing Start opens the chat with the start form (What are we making, Style, Voice, Music, Captions, chapter list, Start planning, Message / Send). No renders were run.

## Secrets and personal data scan (tracked files)

- No API keys, tokens or private keys. The only matches are fake fixtures in `src/main/diagnostics/collect.test.ts` that test the redaction code.
- Email addresses: only the third-party copyright lines in `NOTICE` (a package author's address, normal for licence text) and obvious test fixtures (`me@x.io`, `bob@example.com`). No tracked `.env`, `.pem`, `.key` or `settings.local` files.
- Absolute `/Users/` paths: `docs/HANDOFF.md` once named a developer's home folder and local project names; removed afterwards (commit 321ea10, still present in older history, see `docs/PUBLIC-READINESS.md`). Other `/Users/` hits are test fixtures (`jane.doe`, `me`) and a spec description of the privacy guard.

## Verifier incident (disclosed)

While launching the app I first overrode `HOME` to isolate data. That made pnpm try to recreate `node_modules` with a different store, which wiped it. I killed it, deleted `node_modules` and ran `pnpm install --frozen-lockfile` again, then ran the Electron install script to restore the binary. The tree is clean (`git status` empty) and the lockfile is untouched, but the local `node_modules` was rebuilt. Nothing tracked changed.

## Verdict

No blockers to release for functionality. Fix before shipping: the CSP font-src defect, the HANDOFF.md personal path, and ideally the five over-length files and the missing electron-builder row.

## Resolved

- CSP: `font-src 'self' app-media:`; a fresh-profile dev launch (CDP 9351) shows 0 console errors. Guarded by `src/main/csp.test.ts`.
- `docs/THIRD-PARTY.md`: electron-builder row added (tables regenerated with `node scripts/notices.mjs`).
- `docs/HANDOFF.md`: personal absolute path removed. Remaining `/Users/` hits are test fixtures and a spec description.
- Over-length files split with behaviour unchanged: `versions/store.ts` (save-draft, rollback), `generations/store.ts` (chat-entries, notes), `modules/service.ts` (types), `chat/service.ts` (open), `shared/ipc/contract.ts` (contract-core). All are now under 150 lines.

## Post-template verification

Branch `hassanprodeveloper/Development` after the merge of specs 019-045. Independent run in the real app: `electron-vite dev` with `--remote-debugging-port=9650` and a scratch `--user-data-dir` (a copy of the real data dir, which was not touched), driven over CDP at 1440x900 and 1000x500, dark and light. Screenshots: `shots16/` in the session scratchpad (61 files).

### What was checked

- First run (Claude ready gate), Home landing (destination select, typed first message, Start), Home dashboard (KPIs, Continue, Collections).
- Gallery (search, sort, A to Z), Gallery detail, Collections (empty state and New collection dialog), Library (Voices, Music, Reference media empty and with three pasted images), Brand kits (list and editor), Storage (bars, tree expand, selection toolbar, trash, tools, export), Setup, Activity (list and inspector), Settings dialog (General, Claude, Storage and data, Tools, Diagnostics, About).
- Modals at 1000x500: Start dialog, New collection and Settings keep the header and footer fixed and scroll the body.
- Light theme: chat with the artifact panel, Home, Gallery, Storage, Settings.
- One real Claude turn in a new scratch generation: first message from Home, thinking and tool rows with the live activity line, "Worked for 5s", a two-question stepper (the answer to the last question auto-continued the turn), a message queued mid-turn (Queued card, then sent after the turn), an image pasted into the composer and sent (Claude read it), streamed text, in-chat plan card. Artifact side panel on an existing generation: preview, versions, design brief, settings, files, close and reopen.

### Defects found and fixed (4 commits)

- Home: unselected destination cards used the `muted` variant, which has no surface in dark mode, so they looked like loose text. Now `default`.
- Home: KPI, Continue and Collections grids used `repeat: 'fill'`, leaving an empty track at the right (KPI row ended at 1183px while Continue ran to 1416px). Now `fit`.
- Gallery and Continue cards: the destination line repeated the title for untitled generations ("YouTube Short" twice), and Open buttons sat at different heights in a row. Added `cardSubtitle` (tested), badge row has a fixed minimum height.
- Settings > Storage and data said "5 generations" while Home said 12. The Storage list only holds generations with a video, so the label is now "5 videos" (`videosLabel`, tested).
- Chat: the thumbnail of an attached image sat at the right end of the bubble, not on its left edge.

### Open (not fixed)

- Activity page: the header and the list start 8px to the left of every other page title (full-bleed console layout from the template). Cosmetic.
- Home: the landing composer and destinations are a centred 45rem column while the dashboard below is full width; deliberate in the template, but the left edges differ.
- Gallery cards for untitled generations all read "YouTube Short" or "YouTube video"; nothing distinguishes them (needs auto-titles).
- Preset voices in Library > Voices have no Play button (only the user's own recording does). Superseded: preset voices were removed and sample voices are playable cards (spec 038, ADR 0021).
- Console: 5 Astryx warnings "focus return: no element could take focus when a layer closed" after closing dialogs (library warning, no user effect). No errors, no uncaught exceptions, no IPC errors seen.
- The app window vanished once between two CDP runs (process still alive, no page target). Not reproduced after a restart; cause not found.

### Not verified

- First-run states other than "Claude ready" (Claude missing, not signed in, tools missing or installing); no safe way to simulate them here.
- Approve, draft render, final render and the rendered video inside the artifact panel for a new generation (no render was run); export, Re-voice and Clear history actions; Collections with items; a real drag-and-drop file drop (paste was used, the native file picker cannot be driven over CDP).
- Window sizes below 1000x500, and macOS only (no Windows or Linux).
