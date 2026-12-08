---
id: 009
title: Images, sliders and PDF posts
status: in-progress # draft | approved | in-progress | done
---

## Goal

The user makes a single image or poster, a slider (carousel) or a PDF post end to end: the start dialog lists them, the agent asks the questions each kind needs, writes HTML and the app exports PNG files or a PDF into a version the user sees in the chat.

## Rules taken from ADRs (not open)

ADR 0008: all output is HTML and CSS rendered by a browser engine, no image-generation models, photos only from user-supplied assets. ADR 0010: one generation, one output, kind and destination locked, every change a version, the newest current, roll back deletes newer ones to trash. ADR 0011: the agent has no shell; it acts through app tools (`write_files`, `render`). ADR 0003: output goes through a capability with a contract suite. ADR 0015: the browser runs as a separate downloaded process. ADR 0016: the media protocol is extended in one function with a test, and the renderer CSP gains only what is needed. Architecture section 6: image = PNG capture, slider = one capture per slide in order, PDF post = the composition printed to PDF. Roadmap slice 9: image export, slider export, PDF export, kind-specific start options, gallery support for the new kinds.

## Facts checked on the current code (2026-12-09)

- The `browser` module is Chrome headless shell 158, already downloaded by setup (`modules/manifests/browser.json`). The Hyperframes CLI has no PDF output and `snapshot` is a video-timeline tool, so stills are exported by running the browser module directly as a separate process (`--screenshot`, `--print-to-pdf`). Task 1 proves the exact flags with a real run and records them here.
- `DESTINATIONS` has `instagram-post` and `linkedin-post` (image), `instagram-carousel` (slider), `linkedin-document` (pdf) and no poster. `canvasOf` returns sizes for video destinations only. The `render` tool and the build gate refuse any kind other than `video`; `Version` stores `draftFile` and `outputFile` as video paths; the `result` block and the player assume an `.mp4`; `app-media` serves `.mp4` only (ADR 0016).
- The system prompt says other kinds are not available yet.

## Browser flags (checked with a real run, chrome-headless-shell 158.0.8127.107, 2026-12-09)

- PNG: `--headless --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=W,H --screenshot=<out.png> file://<page>` writes a PNG of exactly W x H.
- PDF: `--headless --disable-gpu --no-pdf-header-footer --print-to-pdf=<out.pdf> file://<page>`; a page with `@page { size: Wpx Hpx; margin: 0 }` and one block per page gives one PDF page per block (checked: 2 blocks, `/Count 2`).
- Offline and static: a `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src file: data:; style-src 'unsafe-inline'; font-src file: data:">` injected into a temporary copy of the page blocks inline scripts and every remote request (checked: the inline script did not run). `--blink-settings=scriptEnabled=false` must not be used: with it the capture writes no file. `--host-resolver-rules="MAP * ~NOTFOUND"` is a second guard. Chrome rejects a path in a `file:` source, so the "composition folder only" rule is enforced by checking every `src`, `href` and `url(...)` in the page before the run, plus a `<base href>` on the temporary copy so the page can sit outside the composition folder.
- PDF per-page previews: one screenshot per page of the same temporary copy, moved up by `index * H` with `overflow: hidden` on the document.

## User stories

- As a creator, I want to make a poster or a post image and get a PNG at the right size.
- As a creator, I want a carousel as an ordered set of slides I can flip through in the chat.
- As a creator, I want a PDF post (a LinkedIn document) with pages I can preview and download.
- As a creator, I want the agent to ask what that kind needs, such as how many slides and what each says.

## Acceptance criteria

- [ ] **Start dialog** lists Poster (new), Instagram post, LinkedIn post, Instagram carousel and LinkedIn document under their kinds. Temporary canvas sizes (replaced by presets in slice 13): poster 1080x1620, instagram-post 1080x1350, linkedin-post 1200x627, instagram-carousel 1080x1350 per slide, linkedin-document 1080x1350 per page. Limits: slider 10 slides, PDF 20 pages.
- [ ] **Capability `StillExporter`** (`export({kind, compositionDir, canvas, outDir, signal}) -> AsyncIterable<StillEvent>`): `progress`, `done {files}` (ordered), `error`. One contract suite runs against `FakeStillExporter` and `ChromeStillExporter`. Cancel kills the process tree (reuse `kill-tree`).
- [ ] **Image:** `index.html` is captured at exactly the canvas size to `output.png`. **Slider:** `slides/NN.html` (two-digit order, up to 10) are captured in order to `slide-NN.png`; a missing or gapped sequence is a clear error. **PDF post:** `index.html` contains one `<section class="page">` per page, each exactly the canvas size; the app injects `@page { size: W H; margin: 0 }` and a page break into a temporary copy, prints to `output.pdf`, and makes one preview PNG per page. Counts above the limits are errors (tested with fixtures).
- [ ] **Static and offline:** stills run no scripts and load no remote files. The exporter disables JavaScript and blocks network requests; images only from the composition folder (tested: a fixture with a remote image and a script produces neither).
- [ ] **One stage:** a still has no draft. `render` exports straight to a `final` version and shows a `result` block; there is no Approve step. Request changes is a normal chat message, and the next export creates the next version (ADR 0010).
- [ ] **Versions:** `Version` gains `media` (`video` default, `image`, `slider`, `pdf`) and optional `outputFiles`; `draftFile` stays the primary preview image for stills, `outputFile` the deliverable (`output.png` or `output.pdf`, the first slide for sliders). Roll back, trash and the file list work for the new kinds (tested). Old version records still parse.
- [ ] **Tools:** `write_files` and `render` work for every kind after plan approval; the tool list is unchanged. A failed export goes back to the agent in the same turn (same 2 fix attempts as video, then an error block with Retry), through the same fix-retry accounting.
- [ ] **Chat:** the `result` block carries `media` and `files`; the UI shows one image, a slide strip with previous and next (sliders and PDF previews), and a "Download PDF" is only offered in the Gallery export. Progress shows "Exporting slide 3 of 8".
- [ ] **Playback security:** `app-media` additionally serves `.png` under `versions/` (same jail, symlink and range tests); the CSP gains `img-src app-media:` and nothing else. PDFs are never served to the renderer.
- [ ] **Kind-specific agent behaviour:** the system prompt has one section per kind (rules, composition format, limits, what to ask) and keeps the video section; a prompt test asserts each section and that video rules do not leak into stills. Start form: stills show description and style only (no voice, music or captions).
- [ ] **Gallery** (after 006): thumbnails for stills are the first PNG, served as is; export saves the PNG, the PDF, or copies the slides into a folder chosen in a dialog opened by main; the kind filter lists the new kinds.
- [ ] Covered by tests with `FakeAgent` and `FakeStillExporter`; the real exporter has an argv test and a real run; manual run in the real app with the real CLI: one of each kind, edit, roll back.

## Design

- **Canvas and limits:** `src/shared/canvas.ts` (`canvasOf` covers all destinations, `MAX_SLIDES`, `MAX_PDF_PAGES`); `src/shared/generation.ts` (`poster` destination, kind `image`).
- **Port and adapters:** `src/main/still/{port,fake,contract-suite,chrome,chrome-args,pdf-prepare,slides}.ts`; `chrome.ts` runs the `browser` module binary (path from the same module state the renderer uses), one process per file, serial.
- **Build:** `src/main/build/run-still.ts` (progress block, export, version save, result block), `build/session.ts` chooses video or still by kind; `versions/store.ts` gets `saveStill`.
- **Schemas:** `src/shared/still.ts` (`StillEvent`, `StillKind`); `Version.media`, `Version.outputFiles`; `result` block `media` and `files`.
- **IPC:** none new. Previews travel through `app-media://`.
- **UI:** `ResultBlock` (image and strip), new `SlideStrip.tsx`, `ProgressBlock` label; Astryx, read `docs/UI-ASTRYX.md`. Wireframes `#start` and `#generation`.

## Touches (for the orchestrator)

- Shared: new `src/shared/still.ts`; **`src/shared/blocks.ts`** (`result` fields; 007 also edits), **`src/shared/version.ts`** (007 also edits), `src/shared/canvas.ts`, `src/shared/generation.ts` (008 and 007 also edit). No change to `ipc/contract.ts` or `agent-tools.ts`.
- Main: new `src/main/still/`, `build/run-still.ts`, **`build/session.ts`** (gate and kind switch; 007 and 008 also edit), `build/run.ts` (result block fields), `versions/store.ts`, `versions/detail.ts`, `media/serve.ts` (+ test; 006 also edits), `window.ts` is **not** touched: the CSP lives in `src/renderer/index.html`; `chat/start-form.ts`, `generations/context.ts`, **`agent/system-prompt.ts`**, `agent/tool-descriptions.ts` (text only), `index.ts` (exporter wiring).
- Renderer: `components/blocks/ResultBlock.tsx` (007 also edits), `ProgressBlock.tsx`, new `SlideStrip.tsx`, `index.html` (CSP), `lib/build-view.ts`. Gallery files only in the last gated task.
- Dependencies: none new (`pdf-lib` is not needed because a PDF post is one HTML file).
- Conflicts: highest with 007 (`ResultBlock`, `blocks.ts`, `version.ts`, `session.ts`, prompt) and 008 (`session.ts`, prompt, `start-form.ts`). Build 009 after 007 and 008 have merged, or keep its tasks 1 to 6 (new folders only) in parallel and run the rest serially.

## Out of scope

Destination presets, safe areas and length warnings (13), user-uploaded photos and brand assets (10), animated GIF export, video slides, speaker or voice for stills, text-to-PDF accessibility tags, password or compression options, more than 10 slides or 20 pages, uploading to a platform, Gallery features beyond the last task (006).

## Tasks

- [x] Docs and facts: real run of the browser module for PNG at an exact size and for PDF with `@page`, with JavaScript and network disabled; record the flags; ADR 0016 amendment for `.png` and `img-src`; poster destination note
- [x] Schemas: `poster`, canvas table for all destinations, limits, `Version.media` and `outputFiles`, `result` block `media` and `files`, `StillEvent` + tests (old versions still parse)
- [x] `StillExporter` port, `FakeStillExporter` and contract suite
- [x] Chrome exporter, image: argv builder, run, cancel, offline guard + tests
- [x] Chrome exporter, slider: ordered `slides/NN.html`, gap and limit errors + tests
- [x] Chrome exporter, PDF: inject `@page`, print, per-page previews, limit + tests
- [x] Version store `saveStill`, roll back, trash and file list for the new kinds + tests
- [x] Build: `run-still`, `render` tool and gate by kind, fix-retry accounting, result block + tests with fakes
- [x] `app-media` serves `.png`, CSP `img-src`, path-jail tests
- [x] Start form per kind, context line with canvas and limits, `canvasOf` use in the build + tests
- [x] System prompt per-kind sections and tool description text + prompt tests
- [ ] UI: image and slide strip in `ResultBlock`, progress label, `SlideStrip`
- [ ] Gallery support for stills (thumbnail, export, filter); gated on slice 006 being merged
- [ ] Manual run in the real app with the real CLI, one of each kind; mark spec done

## Decisions taken (for owner review)

1. **Stills are exported by driving the downloaded browser directly,** not through Hyperframes, because the CLI cannot print PDF and its snapshot command is for video frames. Same module, same separate-process rule (ADR 0015 spirit).
2. **A new capability `StillExporter`** sits beside `Renderer` instead of widening the video port, so the video queue and tests are untouched.
3. **Add a `poster` destination** (kind image, 1080x1620, 2:3). The roadmap promises "poster" but no destination exists; slice 13 will reshape the list.
4. **Temporary canvas sizes** as listed above; limits 10 slides, 20 PDF pages. All replaced by presets in slice 13.
5. **No draft stage for stills:** they render in seconds, so a draft and an Approve step add only friction.
6. **Slider = one HTML file per slide (`slides/NN.html`); PDF = one HTML file with `section.page`.** The agent needs no merge tool, and no PDF library is added.
7. **Stills are static:** JavaScript off, network off, composition-folder files only. Deterministic output and a smaller attack surface.
8. **PDF previews are PNGs per page;** the renderer never receives the PDF (no PDF viewer privilege, CSP stays small). Download is through Gallery export.
9. **Versions keep `draftFile` as the primary preview** for stills and add `media` and `outputFiles`, so existing code and old records keep working.
10. **Slider export to a folder** of PNGs (no zip dependency).
11. **Same two automatic fix attempts** as video for a failed export.
12. **Design guard and style guide apply to stills** through the same hooks once 007 has merged; no kind-specific guard rules yet.

## Open questions

None that block the build. Notes: the Chrome headless shell flags are version specific and are pinned by the module manifest, so a browser upgrade needs the exporter's real-run test. Remote web fonts and images are blocked on purpose, so stills use system fonts until brand kits (10) supply local fonts.
