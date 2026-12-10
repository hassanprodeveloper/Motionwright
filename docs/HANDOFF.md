# Handoff: build Motionwright v1, slice by slice

Paste the prompt below into a fresh session in this repo. Keep it up to date when decisions change.

```markdown
You are taking over a project that has been fully designed but not yet built. Your job is to build v1 in vertical slices, following the repo's own workflow. Do not redesign anything. If a doc and your instinct disagree, the doc wins; if a doc is wrong or missing something, stop and ask.

## What the product is

Motionwright is a free, open-source Electron desktop app (macOS and Windows) that gives content creators one place to make videos, images, carousels and PDF posts through an agentic chat. It drives the user's own installed Claude Code CLI. Everything is built and stored locally.

v1 generates motion graphics only (no footage or people on screen). Editing the user's own recordings is a later phase.

## Read first, in this order

1. `CLAUDE.md` (project rules; it is short and authoritative)
2. `docs/vision.md` (scope, what is deferred and why)
3. `docs/GLOSSARY.md` (use these words in code, UI copy and prompts)
4. `docs/decisions/README.md`, then ADRs 0001 to 0014 (the decisions; do not reopen them)
5. `docs/roadmap.md` (the slice order and each slice's tasks)
6. `docs/wireframes/index.html` (open in a browser; structure only, not visual design)
7. `specs/README.md` and `specs/_templates/` (how specs are written)
8. `docs/UI-ASTRYX.md` (before any UI work), `docs/CONTEXT-MANAGEMENT.md`

## Reference material outside the repo

Earlier prototypes show a working local pipeline. Read them for patterns, do not copy blindly:

- `kine-intro`, `kine-intro-b` and `kine-social`: local Hyperframes prototype projects kept outside this repo (templates, per-destination sizes).
- Voiceover there is Kokoro (preset voice `af_heart`) through `npx hyperframes tts`, run one sentence at a time and mixed with numpy. Word timing is from Parakeet. Music is synthesized in code (`kine-intro/tools/music.py`). No voice cloning was ever used.
- Hyperframes was pinned at 0.10.21 there. Pin deliberately in our manifest.

## The rules that matter most (details are in the ADRs)

- **Code first, model second (0001).** Anything doable in code is done in code. Claude is only for the planning chat, script, scene design and edits.
- **Local-first (0002, amended by 0012).** No accounts, no server of ours. What leaves the machine is prompts to Claude and, when research is on (the default, visible, switchable), search text.
- **Modular (0003).** The app depends on capability interfaces we own. Each upstream repo sits behind an adapter plus a manifest with a pinned version. Maintainer-only modules in v1. One contract test per capability.
- **Claude CLI (0004).** Drive the user's own `claude` in non-interactive mode. Never read, copy or store credentials, and never call Anthropic's API with the user's login. Handle three states: not installed, installed then gone or broken, not signed in.
- **Licensing (0005).** No AGPL or GPL code, no non-commercial material, no Remotion, no Lemo-Opuscar, no cloud-only repos. Record each module's license in its manifest. Credit borrowed material in `NOTICE`.
- **Platforms (0006).** macOS (Apple Silicon and Intel) and Windows x64. No hard minimum spec; detect the machine and enable what can run. Manage our own copies of ffmpeg, a browser engine and a Python environment. Do not rely on Homebrew.
- **Voice (0007, 0013).** Sample voices from a downloadable pack, spoken by the Chatterbox voice engine; users can add or record their own voice with a rights confirmation, and can upload "narration recordings" that play as-is (amended by 0021).
- **HTML rendering (0008).** Video, images, sliders and PDFs are HTML compositions rendered by a browser engine. No image or video generation models.
- **User owns data (0009).** Full create, read, update and delete on everything, trash with undo, a Storage screen.
- **Generations (0010).** One generation makes one output. Kind and destination are chosen at the start and are locked. Every change is a new version. Rollback makes an older version current and deletes the newer ones (to trash). The Gallery shows current versions.
- **Gallery detail (0010).** Opening a Gallery item shows a preview of the current version, its settings, and its previous versions. Previous versions are preview-only (view, or roll back to). A "Continue in chat" button opens the generation's chat. Edits always apply to the current version; to change an older version, roll back to it first.
- **Agent harness (0011).** Chat is typed message blocks (Zod schemas). The first message is an app-drawn form. The agent acts only through app-provided tools, with no general shell. Context lives in per-generation state files, including a feedback log. Locked fields are enforced in the tool layer.
- **Design brief (0014).** Copy design produces text. This is not a template system.

## Do not build (deferred)

Voice cloning, templates or a template gallery, Lemo styles, a clip finder, Linux, user-installed modules, several outputs per generation, editing uploaded recordings.

## How to work

For each slice in `docs/roadmap.md`, in order, finishing one before starting the next:

1. **Spec.** Write `specs/features/NNN-name.md` from the template. Keep it small. Include the schemas you will add to `src/shared/`, the IPC channels, acceptance criteria and a task list. **Stop and show the spec to the user. Do not implement until the user approves it.**
2. **Tests first** (`/tdd`). Use fakes for the Claude CLI and for slow tools. Add the contract test for any new capability.
3. **Implement in small tasks.** One task, one Conventional Commit, build working after each.
4. **Run `pnpm check`** (typecheck, lint, test) before every commit.
5. **IPC:** add the channel and Zod schema to `src/shared/ipc/contract.ts`, implement it in `src/main/ipc/handlers/<domain>.ts`, compose in `handlers/index.ts`, and call it from the renderer through `lib/ipc.ts`. Never use Node or Electron APIs in the renderer.
6. **UI:** read `docs/UI-ASTRYX.md` first, use the Astryx CLI instead of guessing component APIs, use components and theme tokens (no raw hex or px). Match the structure in the wireframe.
7. **Finish the slice:** mark the spec done, confirm the outcome in the real app (`pnpm dev`), and then log ONE Traject entry for the whole slice using the `traject-save-task` skill. Use only real facts from the commits and diffs. If the Traject project cannot be resolved from `package.json`, ask the user which project.
8. Report in a few lines: what shipped, how you checked it, what is left, and any decision you need.

## Slice order

0. Claude terms check (a decision step, not code)
1. Claude readiness
2. Tool setup
3. Start and chat
4. Build and watch
5. Edits and versions
6. Gallery (grid and generation detail)
7. Quality guardrails and styles
8. Voice, captions and music
9. Images, sliders and PDF posts
10. Brand kits
11. Web research
12. AI-assisted brand kit
13. Destination presets
14. Design brief
15. Collections
16. Storage and data control
17. Platform assistants
18. Release

## Gates and stop conditions

- **Slice 0 is a gate.** Read Anthropic's current terms for products built on Claude Code. Record the finding in ADR 0004 and show the user. If the model is not allowed, stop and ask. Do not start slice 3 before this is settled.
- **Before slice 3,** design the agent-to-app contract (message blocks and app tools) and test it with a fake agent before wiring the real CLI. Slices 3 to 5 depend on it.
- **Stop and ask** if: a spec needs a decision the ADRs do not cover; an upstream repo's license is unclear; a feature seems to need a model call that code could do; a change touches Electron security flags in `src/main/window.ts` (needs a decision doc); you would need to edit `astryx-themes.ts`, `pnpm-lock.yaml`, `out/` or `release/` by hand.
- **Do not** add dependencies casually. Prefer well-known libraries. State the reason for any new one in the spec.
- Keep files under 150 lines and one responsibility each. Strict TypeScript, no `any`, schemas as types.

## Open assumptions to confirm with the user early

1. "Upload voice" means uploading a narration recording used as-is (not cloning).
2. Rollback deletes newer versions, moved to trash with the normal undo period.
3. Web research is on by default with a first-use notice and a switch.
4. The app license (MIT or Apache-2.0 are the leading choices) is decided before slice 18.

## Start now

Check that the repo builds (`pnpm check`), then begin with slice 0 and slice 1's spec. Show both to the user for approval before writing code.
```
