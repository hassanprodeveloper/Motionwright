# Motionwright

![Motionwright](docs/brand/kit/social/readme-banner-1600x400.png)

Free, open-source motion graphics for creators. You describe a video, a slide set or a poster, Claude builds it as code, and the app renders it on your computer. Your files and renders stay on your machine.

**Status: pre-release.** There is no installer and no download yet. Today you can run it from source (below). Nothing here promises a release date.

## What it does

- Start from a plain description or a form, pick a destination (Reel, Ad, YouTube video and others) and review a plan before anything is built.
- Watch the build, then edit by chatting. Every edit is a new version you can roll back to.
- Add narration, captions and music, brand kits (colours, fonts, logo), images, sliders and PDFs.
- Keep a gallery of everything you made, with trash, clear-cache and export controls in Settings.

## What you need

- A **Claude Code subscription** and the Claude Code program installed and signed in. Motionwright drives your own Claude Code; it never asks for, stores or sees your credentials and needs no API key.
- **macOS** (Apple Silicon or Intel) or **Windows** (x64). Other systems are not supported.
- Disk space for downloaded tools. Download sizes from the app's own module list: ffmpeg and ffprobe about 25 MB each and the headless browser about 105 MB (required, about 155 MB together), then optional the voice pack (70 sample voices, about 18 MB), the voice engine that speaks in them (about 3.5 GB) and the captions model about 486 MB plus its runtime. See [docs/VOICES.md](docs/VOICES.md). Renders and your projects need more on top.
- Internet for first-time downloads, Claude, web research and, for now, the animation library that compositions load from a CDN.

## Run it from source

You need Node.js 22 or newer and [pnpm](https://pnpm.io).

```bash
pnpm install
pnpm dev      # run the app
pnpm check    # typecheck + lint + test
pnpm build    # compile check (does not make an installer)
```

On first start the Setup page checks Claude and offers the tool downloads.

## Where your data lives

Everything is on your computer, in the app's per-user data folder (Electron's `userData` for the app name "Motionwright"). Your projects are under `data/` there and downloaded tools under `tools/`. Settings has a data-control area to see sizes, clear caches, use the trash and export everything as a `.zip`. The exact folder per operating system has been checked on macOS only.

## Privacy

- No account, no server of ours, no telemetry.
- What leaves your computer: your messages and the content needed to build go to Claude through your own Claude Code; web research (on by default, switch in Settings) sends search text through Claude and fetches pages from your computer; tool downloads come from GitHub, Hugging Face and Google's Chrome for Testing host.
- "Copy diagnostics" in Settings builds a text for bug reports with versions, system facts, tool health and recent errors, and leaves out files, titles, prompts and chats. Read it before you paste it.

## Known limits

- Windows and Apple Silicon have not been tested on real machines by the maintainers. Linux is not supported.
- Several platform limits (for example title lengths, Reel and Ad durations) are marked unverified in the app and the specs.
- Nothing has been packaged, signed or notarised yet; see `docs/RELEASE-CHECKLIST.md`.

## Contributing

See `CONTRIBUTING.md` and `CODE_OF_CONDUCT.md`. Security problems go through private reporting, see `SECURITY.md`. Bugs go through the issue template and ask for the diagnostics text.

## Licence

Apache License 2.0, see `LICENSE`. Third-party software and credits are in `NOTICE` and `docs/THIRD-PARTY.md`. Downloaded programs such as ffmpeg and the speech runtime are separate programs under their own licences and are not part of this repository.

The brand assets under `docs/brand/` and their fonts are not covered by that statement; their licence is still to be decided by the owner.
