---
id: 013
title: Destination presets
status: done # draft | approved | in-progress | done
---

## Goal

Every destination has one preset (size, length limits, safe area, deliverable format, count limits, the questions that matter) kept as data, so the build exports at the right size, the preview shows the safe area, the agent and the app warn before a limit is crossed, and the start form asks destination-specific questions.

## Rules taken from ADRs (not open)

ADR 0010: kind and destination are locked for a generation, so a preset is read once and never changes under it (the preset used is copied into `state/preset.json`, like a brand kit snapshot in 010). ADR 0001: code decides, the model proposes: sizes, limits and warnings are computed in code, the agent only receives the preset as context and asks the questions. ADR 0003: no capability; presets are a pure data module in `src/shared/presets/`. ADR 0011: the agent has no shell and the tool layer validates every setting. ADR 0018: reuse before build (see Prior art). Roadmap slice 13: presets as data, layout rules in code, length warnings, destination-specific agent questions, renderer sizing, safe-area overlay in preview. 009 left temporary sizes and limits in `canvas.ts` and `generation.ts`; this slice replaces them. Glossary: **Destination Preset** is a size, aspect ratio and length limits for a target.

## Facts checked on the current code and on the platforms (2026-12-09)

Code: `DESTINATIONS` (`src/shared/generation.ts`) holds id, label, kind; `canvasOf` and `MAX_VIDEO_SECONDS = 60` (`src/shared/canvas.ts`) are used by `ChatPage`, `GalleryDetail`, `turn-context.ts`, `system-prompt.ts`, `audio/wire.ts`, `build/session.ts`, `build/run.ts`. 009 (approved) adds `poster` and per-kind limits (10 slides, 20 PDF pages) in `canvas.ts`.

Platform values, from official pages fetched on **2026-12-09**. Each carries `status: documented | unverified` and a `source` URL in the data (task 2). Anything not on an official page is `unverified` and uses the conservative default shown.

| Destination                                       | Value                                                                                                           | Status                                                                                                                                                        | Source                                                                                              |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| YouTube Short                                     | up to 3 minutes; vertical upload; max 1080p; no aspect ratio stated                                             | documented                                                                                                                                                    | https://support.google.com/youtube/answer/10059070                                                  |
| YouTube video                                     | MP4, H.264 High, AAC-LC, stereo 48 kHz, 16:9 standard, vertical and square also accepted, 1080p about 8 Mbps    | documented                                                                                                                                                    | https://support.google.com/youtube/answer/1722171                                                   |
| YouTube video                                     | 15 minutes without verification, up to 12 hours or 256 GB                                                       | documented                                                                                                                                                    | https://support.google.com/youtube/answer/71673                                                     |
| YouTube thumbnail                                 | 3840x2160 (video), 2160x3840 (Short), 16:9 or 9:16, 50 MB max, JPG or PNG                                       | documented                                                                                                                                                    | https://support.google.com/youtube/answer/72431                                                     |
| Instagram Reel (API publishing)                   | 3 s to 15 min, 23 to 60 fps, H.264 or HEVC, AAC, MP4 or MOV, 300 MB, max width 1920, 9:16 recommended           | documented (API only)                                                                                                                                         | https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media |
| Instagram feed image (API)                        | JPEG only, 8 MB, ratio 4:5 to 1.91:1, width 320 to 1440, sRGB                                                   | documented (API only)                                                                                                                                         | same page                                                                                           |
| Instagram carousel (API)                          | up to 20 images or videos, all cropped to the first item's ratio (default 1:1)                                  | documented (API only)                                                                                                                                         | https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/content-publishing      |
| LinkedIn document post                            | PDF, PPT(X), DOC(X); 100 MB; 300 pages; every page the same size                                                | documented                                                                                                                                                    | https://www.linkedin.com/help/linkedin/answer/97459                                                 |
| LinkedIn document (ads)                           | recommended under 10 pages; vertical, horizontal or square                                                      | documented                                                                                                                                                    | https://business.linkedin.com/advertise/ads/sponsored-content/document-ads/specs                    |
| LinkedIn image (ads)                              | JPG, PNG, GIF; 5 MB; horizontal 1.91:1 recommended 1200x628, square 1200x1200, vertical 4:5 720x900 mobile only | documented (ads)                                                                                                                                              | https://business.linkedin.com/advertise/ads/sponsored-content/single-image-ads/specs                |
| LinkedIn video (ads)                              | MP4; 3 s to 30 min; 75 KB to 500 MB; 4:5, 9:16, 16:9, 1:1; 30 fps recommended; AAC                              | documented (ads)                                                                                                                                              | https://business.linkedin.com/advertise/ads/sponsored-content/video-ads/specs                       |
| LinkedIn carousel (ads)                           | 2 to 10 cards, 1:1, 1080x1080 or more, 10 MB per file                                                           | documented (ads)                                                                                                                                              | https://business.linkedin.com/advertise/ads/sponsored-content/carousel-ads/specs                    |
| Instagram Reel, in app                            | maximum length, minimum fps and resolution                                                                      | **unverified**: the official help page (help.instagram.com/1038071743007909) rendered no text to our fetch; third-party guides disagree (90 s, 3 min, 15 min) | none                                                                                                |
| Safe areas for Shorts, Reels, posts and carousels | the covered areas (title, caption, buttons, profile grid crop)                                                  | **unverified**: no official page gives pixel or percentage values                                                                                             | none                                                                                                |
| Organic LinkedIn image post size                  |                                                                                                                 | **unverified**: only the ads page above is official                                                                                                           | none                                                                                                |

Conservative defaults for unverified items (chosen by us, labelled "app default" in the UI, never described as platform rules):

- Reel length: 90 s (the lowest figure seen anywhere), minimum 3 s (documented for API).
- Vertical safe area (Short, Reel): keep text and logos inside top 12 %, bottom 20 %, sides 6 % trimmed. Square and 4:5 posts and slides: 5 % on every side.
- Frame rate 30 fps (documented as recommended on LinkedIn, inside the Instagram API range, matches YouTube "as recorded").

## User stories

- As a creator, I want the right size for where it is going, so that nothing is cropped or blurry.
- As a creator, I want to see the safe area in the preview, so that captions are not hidden by the app's buttons.
- As a creator, I want a warning before I exceed a limit, so that the upload does not fail.
- As a creator, I want the agent to ask what a LinkedIn document or an Instagram carousel needs, so that I do not explain the format.

## Acceptance criteria

- [x] **Schema:** `DestinationPreset {id, label, kind, canvas {width,height}, ratio, formats: {deliverable, previewMime?}, duration? {min, max, appMax}, count? {min, max, appMax}, fps?, maxBytes?, safeArea {top,right,bottom,left} (fractions 0 to 0.4, `status`), limits: [{field, value, status 'documented'|'unverified', source URL or null, checkedAt}], questions: [{id, label, kind 'text'|'select'|'number'|'toggle', options?}]}`. Zod everywhere. A test fails when a `documented` limit has no `https` source or a `checkedAt`.
- [x] **Data:** one TypeScript object per destination in `src/shared/presets/<id>.ts`, validated at import by a test. Destinations: the nine of 009 (youtube-video, youtube-short, instagram-reel, ad, instagram-post, linkedin-post, instagram-carousel, linkedin-document, poster). Sizes: youtube-video and ad 1920x1080, youtube-short and instagram-reel 1080x1920, instagram-post and carousel slide 1080x1350, linkedin-post 1200x628, linkedin-document page 1080x1350, poster 1080x1620 (an app size, no platform). App maximums (`appMax`): youtube-video and youtube-short 180 s, instagram-reel 90 s (unverified), ad 60 s, slides 10, pages 20. Platform maximums are shown as information, never as the target.
- [x] **One lookup:** `presetOf(id)`, `canvasOf(id)` (now derived from the preset, signature unchanged), `DESTINATIONS` and `DestinationId` derived from the preset list. Existing generations and 009 tests keep passing; the old `MAX_VIDEO_SECONDS` is removed and its users read the preset.
- [x] **Snapshot:** on creation the generation gets `state/preset.json`; later builds read that file, not the code, so an app update never changes a running generation. An old generation without the file is given the current preset on first read (tested).
- [x] **Renderer sizing:** the video and still builds use the snapshot canvas and fps; the render refuses a composition whose declared size differs (clear error to the agent, counted in the existing fix-retry).
- [x] **Limit warnings in code:** `checkLimits(preset, {durationSec?, count?, bytes?})` returns warnings `{field, level 'info'|'warn'|'error', message, status}`. Over `appMax` is an error before render; over a documented platform maximum is an error that names the platform; over an `unverified` default is a warning that says "app default, not confirmed by the platform". Tested with a table per destination.
- [x] **Safe-area overlay:** the preview of a video, an image and each slide has a "Safe area" toggle that draws the inset rectangle (and says "app default" when unverified). The overlay is drawn by the UI over the player, never burned into the file (tested: the exported file is unchanged).
- [x] **Agent context:** the generation context gains a "Destination" block (canvas, duration or count limits with their status, safe area, deliverable) inside the existing 6000-character cap. The system prompt tells the agent to keep text inside the safe area and to plan within `appMax`; a prompt test asserts both and that unverified values are called defaults.
- [x] **Questions:** the start form appends the preset's questions after the common fields (for example LinkedIn document: audience, pages, cover page, call to action; carousel: slide count, swipe cue; Short and Reel: opening hook line, loop; YouTube video: chapter list). Answers go into the generation brief (`brief.md`), not into locked fields (tested with `FakeAgent`). A question id unknown to the form builder is ignored with a logged reason.
- [x] **Start dialog:** shows size, ratio and limits under the destination picker (read-only, same text as the context).
- [x] **Deliverable notes:** instagram-post and carousel show "Instagram's publishing API accepts JPEG only; the app in your phone also accepts PNG (unverified)". Export format stays PNG (009); no conversion in this slice.
- [x] Covered by unit tests, `FakeAgent` tests and one manual run in the real app: one generation per destination, overlay on and off, a deliberately too long composition refused.

## Design

- **Schemas and data:** `src/shared/presets/schema.ts`, `src/shared/presets/<id>.ts`, `src/shared/presets/index.ts` (list, `presetOf`, `checkLimits`); `src/shared/canvas.ts` becomes a thin re-export; `src/shared/generation.ts` derives `DESTINATIONS`.
- **Main:** `src/main/presets/snapshot.ts` (write and read `state/preset.json`), `src/main/presets/context.ts` (text block), `chat/start-form.ts` (questions), `chat/apply.ts` (answers into brief), `build/session.ts` and `build/run.ts` (canvas and limit gate), `agent/system-prompt.ts`.
- **IPC** (`src/shared/ipc/contract.ts`): `presets:list` (output: all presets) and `presets:get {destination}`; the renderer needs no more.
- **UI:** `components/SafeAreaOverlay.tsx`, `lib/preset-view.ts` (pure: labels, overlay rectangle, limit text), `StartDialog.tsx` summary line, preview wrappers in `ChatPage` and `GalleryDetail` get the toggle. Astryx: read `docs/UI-ASTRYX.md`; wireframes `#start` and `#generation`.
- **Data:** `<generation>/state/preset.json`; no new global files.

## Prior art

Scouted 2026-12-09 on github.com (API fields `license.spdx_id`, `pushed_at`) and package pages. Candidates for a data set of platform sizes and limits:

| Repo                                                                                     | SPDX                                             | Last push          | Fit                                                                                                                                                                                                                                                                                                                                       |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------ | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| https://github.com/jdevalk/specification.social                                          | MIT (code and data)                              | 2026-08-21         | **Inspiration for the data shape.** Every constraint needs a first-party URL, unknown values are stored as `not-documented`, each platform has `verifiedAt`. This is the rule we need. Content is stills, profile art and text limits; it has no Reel or Short video limits and no safe areas. 2 stars, no releases: do not depend on it. |
| https://github.com/geektao1024/social-media-image-sizes (npm `social-media-image-sizes`) | MIT code, **data CC BY 4.0** (needs attribution) | 2026-11-01, v0.1.0 | Image sizes with safe-area zones, but its safe areas are for banners and covers, not Reel or Short overlays; sources per size are not yet given (its changelog says "next: a source link for every group"). Fails our "official page or unverified" rule. Not used.                                                                       |
| Hootsuite, SocialPilot and similar guides                                                | n/a                                              | n/a                | Third-party blogs; contradict each other on Reel length. Not a source.                                                                                                                                                                                                                                                                    |

Result: no open-source data set covers video destination limits and safe areas with first-party sources, so the data is **written by us from the official pages above** (adapted idea: per-limit `status`, `source`, `checkedAt` from specification.social). No new dependency. Credit the idea in `docs/THIRD-PARTY.md` (inspiration, MIT). A yearly "recheck presets" note goes into the roadmap (platforms change limits without notice).

## Decisions taken (for owner review)

1. **Presets are data in `src/shared/`,** one file per destination, validated by tests; no runtime download, so the app works offline and a release carries a checked set.
2. **Every limit has a status and a source.** `documented` needs an official https URL and a date; everything else is `unverified` with a conservative default. The UI never calls an app default a platform rule.
3. **Two numbers per limit:** `appMax` (what the app builds, chosen for render time and quality) and the platform maximum (information only). 180 s for videos is an app choice, up from 60 s, because the documented limits are far higher; owner may change it.
4. **Reel length default 90 s** because the official in-app page could not be read and sources disagree; the lowest value is the safe one. Revisit after the owner checks the help page in a browser.
5. **Safe-area insets are app defaults** (12 % top, 20 % bottom, 6 % sides for vertical video; 5 % for posts) because no official value exists. Drawn as an overlay only.
6. **linkedin-post becomes 1200x628** (documented ads recommendation) instead of the temporary 1200x627. Organic post sizes are unverified; the ads size is a safe horizontal choice.
7. **Snapshot of the preset in the generation** so updates never change old work (same reasoning as brand kits).
8. **Destination questions live in the preset,** are answered in the start form and recorded in the brief; they never change locked fields.
9. **Export stays PNG and MP4;** no JPEG conversion or re-encode to platform codecs in this slice (Instagram API needs JPEG; the in-app upload is unverified).
10. **YouTube thumbnail and separate Story or Reel cover images are out of scope** (documented sizes are in the table for a later slice).

## Touches (for the orchestrator)

- Shared: new `src/shared/presets/`; **`src/shared/canvas.ts`** and **`src/shared/generation.ts`** (009, 010 and 011 also edit `generation.ts`); **`src/shared/ipc/contract.ts`** (2 channels; 010 and 011 also edit).
- Main: new `src/main/presets/`; **`chat/start-form.ts`** (008 and 010 also edit), `chat/apply.ts`, **`agent/system-prompt.ts`** (007 to 011 edit), `chat/turn-context.ts`, `generations/store.ts` (snapshot at create), `build/session.ts` and `build/run.ts` (009 edits), `audio/wire.ts` (reads canvas), `ipc/handlers/presets.ts`, `ipc/handlers/index.ts`, `src/main/index.ts`.
- Renderer: `ChatPage.tsx`, `GalleryDetail.tsx`, `StartDialog.tsx` (small edits), new `SafeAreaOverlay.tsx`, `lib/preset-view.ts`.
- Dependencies: none new.
- Conflicts: highest with 009 (same `canvas.ts`, `generation.ts`, `session.ts`, prompt) and 010 (`start-form.ts`, `generation.ts`). Build 013 after 009 and 010 have merged. Tasks 1 to 4 (new folder) can run earlier.

## Out of scope

Thumbnails and covers, JPEG or codec conversion, platform upload or publishing, multiple aspect ratios per destination (for example LinkedIn video 1:1 or 4:5, Instagram Story), new destinations (TikTok, X, Facebook, Story), checking real file size against platform caps after encode (a limit warning on duration and count only; byte limits are shown), automatic recheck of platform pages, user-edited presets.

## Tasks

- [x] Facts: re-fetch the sources in the table, record any change, and ask the owner to read help.instagram.com/1038071743007909 in a browser; update Reel statuses (docs only)
- [x] Schema: `DestinationPreset`, `Limit`, `Question` + tests (documented limit needs source and date)
- [x] Data: nine preset files, `presetOf`, derived `DESTINATIONS` and `DestinationId`, `canvasOf` re-export, remove `MAX_VIDEO_SECONDS`; old tests green
- [x] `checkLimits` with a table test per destination and level
- [x] Preset snapshot in the generation (`state/preset.json`), lazy backfill for old generations + tests
- [x] Build gate: canvas and duration or count from the snapshot, mismatch error into fix-retry + tests with fakes
- [x] Agent context block, system prompt rules (safe area, `appMax`, defaults wording) + prompt tests
- [x] `presets:list` and `presets:get` channels, handlers and wiring + tests
- [x] Start form: per-destination questions, answers into brief, unknown id ignored + tests with `FakeAgent`
- [x] UI: `lib/preset-view.ts` + tests
- [x] UI: start dialog summary line
- [x] UI: `SafeAreaOverlay` and toggle in chat and gallery previews
- [x] Manual run in the real app with the real CLI, one per destination; docs: `THIRD-PARTY.md` note, roadmap "recheck presets yearly"; mark spec done

## Open questions

1. **Instagram in-app limits** (Reel length, minimum resolution and fps): the official help page could not be read by our fetch. Recommended default: 90 s and 30 fps stay marked unverified until the owner reads it.
2. **Safe areas:** if the owner has platform design guidance (for example from a creator account), replace the app defaults. Default: keep.
3. **Raise `appMax` for YouTube video above 180 s?** Recommended default: no, until render time on a slow machine is measured (roadmap risk "slow machines").
