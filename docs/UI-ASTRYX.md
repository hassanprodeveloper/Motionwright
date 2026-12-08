# UI: Astryx design system (read only when building UI)

Astryx (Meta, React 19 + StyleX, beta). Docs: https://astryx.atmeta.com/docs/getting-started
CLI (use instead of guessing APIs): `pnpm exec astryx <cmd>`

- `component <Name>` read props before using a component · `search "<q>"` find components/templates/docs
- `template <name> <path>` scaffold a page from a template · `docs <topic>` (theme, tokens, layout, styling-overview)
- `doctor` verify setup · `theme add <slug>` add a theme (regenerates `src/astryx-themes.ts`)

Setup already done: `globals.css` imports reset + astryx CSS; `<Theme>` wraps the app in `main.tsx`.

Brand theme: `src/themes/motionwright/motionwrightTheme.ts` (extends neutral; Ember accent, Paper/Ink neutrals). After editing run `pnpm exec astryx theme build src/themes/motionwright/motionwrightTheme.ts`; the built `motionwright.*` files are committed. Then `pnpm exec astryx theme add motionwright` regenerates `src/astryx-themes.ts`.

Rules:

- Import per component: `import { Button } from '@astryxdesign/core/Button'`.
- Text goes in `label` for Button/Badge/Tab; booleans are `isX`/`hasX`; inputs take `value` + `onChange`.
- Prefer components over raw `<div>`; style via props, then tokens `var(--color-*|--spacing-*|--radius-*)`. No raw hex/px.
- Colors/density changes go through the theme, not per-page overrides.
- The Astryx agent block lives in `AGENTS.md` (added with `astryx init --features agents --agent-docs-path AGENTS.md`), not CLAUDE.md. Keep `pnpm exec astryx doctor` at zero warnings.
- Theme fonts: `src/themes/motionwright/motionwright.fonts.css` (picked up by `theme add`).
