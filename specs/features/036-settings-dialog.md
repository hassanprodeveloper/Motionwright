---
id: 036
title: Settings dialog (settings-dialog template)
status: in-progress # draft | approved | in-progress | done
---

## Goal

Settings opens as a dialog from the rail's Settings item: a category list on the left, one panel on the right, built only from settings and facts the app really has. Nothing is invented; every control reads and writes through existing IPC.

## Prior art

- Template `settings-dialog` (Astryx 0.7.19 page templates, MIT, Meta Platforms; ADR 0018). Taken: the dialog with a `SideNav` of categories next to a scrolling panel, `SettingsCard` (muted card of dividers) and `SettingsRow` (title and help left, control right, stacks when the panel is narrow), the phone-width tab strip. Not taken: search (about 10 settings), profile, billing, shortcuts, appearance, notifications panels (the app has none of these), the `stylex.create` blocks (inline tokens and a small CSS class instead), `@heroicons/react` (core `Icon`).
- No other open-source repo is needed: the template is the repo.

## Acceptance criteria

- [ ] The rail's Settings item opens a modal dialog over the page the user was on; closing returns to that page. The nav id `settings` is unchanged.
- [ ] Categories, each with real content only: General (web research switch, YouTube help switch), Claude (state, version, plan, limits, Re-check, Sign in, install help), Storage and data (data folder with Show in Finder, usage summary, link to Storage), Tools (health rows from `useModules`, link to Setup), Diagnostics (Copy diagnostics), About (version, platform, licence Apache-2.0, third-party licences).
- [ ] No Voice and captions panel and no theme control: no persisted setting exists for them (they are per generation, in the chat).
- [ ] Header and category list stay visible, the panel scrolls (spec 022). Under 640px wide the category list becomes a tab strip.
- [ ] Loading and error states use the shared state components.
- [ ] New additive channels `app:dataFolder` and `app:revealDataFolder` have Zod schemas and handler tests.

## Design

`SettingsDialog` hosted by `Shell` (page `settings` keeps the previous page behind it). `lib/settings-view.ts` holds the category list. Panels in `components/settings/`. Channels in `shared/ipc/contract-appdata.ts`, handlers in `main/ipc/handlers/appdata.ts` (path from `userData/data`, reveal with `shell.showItemInFolder`).

## Not recorded

Voice defaults and captions are generation settings, not app settings, so there is no panel. No theme setting exists.
