# Motionwright

![Motionwright](docs/brand/kit/social/readme-banner-1600x400.png)

Free, open-source motion graphics for creators. You chat with one agent, Claude running through your own Claude Code, and it makes videos, images, logos, voiceovers and brand kits, rendered on your computer. Your files and renders stay on your machine.

**Status: early release.** Version 0.1.1 is out for macOS and Windows as unsigned installers ([Download](#download) below). You can also run it from source. Nothing here promises dates for later releases.

## What it does

- Describe what you want ("a 30-second Reel for a coffee shop"). The agent asks what it needs, can show a plan, renders a quick draft, then the final file. Edit by chatting; every edit is a new version.
- Videos for YouTube, Shorts, Reels, stories, TikTok and ads; thumbnails, posts, carousels, ads and PDF documents; SVG logos.
- Voiceovers in 70 sample voices or your own voice, captions and background music.
- Brand kits (colours, fonts, logo, tone) the agent builds with you and then follows.
- Voice dictation into the prompt box, on your computer by default (⌘E / Ctrl+E).
- Several chats at once in tabs, a job queue for renders, memory of your preferences you can see and edit, and optional web research.
- A Gallery of everything you made (search, versions, rollback, export), Collections to group outputs, Storage with trash and data export, and an Activity log.

## Documentation

- [User guide](docs/USER-GUIDE.md): how to use the app, step by step.
- [Guide for LLMs](docs/LLM-GUIDE.md) and [`llms.txt`](llms.txt): the same facts for an AI assistant helping you.
- For contributors: [`CONTRIBUTING.md`](CONTRIBUTING.md), [`AGENTS.md`](AGENTS.md) and [`CLAUDE.md`](CLAUDE.md).

## Download

Get version 0.1.1 from the [website](https://hassanprodeveloper.github.io/Motionwright/), whose download button picks the right file for your computer, or from the [releases page](https://github.com/hassanprodeveloper/Motionwright/releases/latest).

| Computer             | Installer                                                                                                                                                         |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| macOS, Apple Silicon | [Motionwright-0.1.1-mac-arm64.dmg](https://github.com/hassanprodeveloper/Motionwright/releases/download/v0.1.1/Motionwright-0.1.1-mac-arm64.dmg) (187 MB)         |
| macOS, Intel         | [Motionwright-0.1.1-mac-x64.dmg](https://github.com/hassanprodeveloper/Motionwright/releases/download/v0.1.1/Motionwright-0.1.1-mac-x64.dmg) (196 MB)             |
| Windows x64          | [Motionwright-0.1.1-win-x64-setup.exe](https://github.com/hassanprodeveloper/Motionwright/releases/download/v0.1.1/Motionwright-0.1.1-win-x64-setup.exe) (181 MB) |

The release also has a `.zip` of each macOS app. The builds are not signed yet:

- **macOS:** drag Motionwright to Applications and open it. When macOS says it cannot verify the app, choose **Done** (not **Move to Bin**), open **System Settings → Privacy & Security**, scroll to **Security**, click **Open Anyway** next to Motionwright and confirm. Right-click → Open no longer works on macOS 15 and later. If you prefer Terminal, or macOS says the app is "damaged", run `xattr -dr com.apple.quarantine /Applications/Motionwright.app` and open it again.
- **Windows:** if SmartScreen warns you, choose **More info**, then **Run anyway**.

You still need everything under [What you need](#what-you-need).

## What you need

- A **Claude Code subscription** and the Claude Code program (2.1.339 or newer) installed and signed in. Motionwright drives your own Claude Code; it never asks for, stores or sees your credentials and needs no API key.
- **macOS** (Apple Silicon or Intel) or **Windows** (x64). Other systems are not supported.
- Disk space for downloaded tools. Required: the browser engine (about 105 to 130 MB), ffmpeg and ffprobe (about 20 to 30 MB each). Optional: captions (speech runtime about 108 MB plus the Whisper model about 486 MB), the voice pack (18 MB), the voice engine for voiceovers (about 3.5 GB) and dictation models (46 MB to under 1 GB each). Renders and your projects need more on top.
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

Everything is on your computer, in the app's per-user data folder (Electron's `userData` for the app name "Motionwright"). Your projects are under `data/` there and downloaded tools under `tools/`. Settings > Storage and data shows the folder. Deleted chats and kits go to a trash you can restore from. The exact folder per operating system has been checked on macOS only.

## Privacy

- No account, no server of ours, no telemetry.
- What leaves your computer: your messages and the content needed to build go to Claude through your own Claude Code; web research (on by default, switch in Settings) sends search text through Claude and fetches pages from your computer; tool downloads come from GitHub, Hugging Face, the Python package index and Google's Chrome for Testing host; fonts and the animation library come from jsDelivr. Only if you turn them on: cloud dictation sends audio to OpenAI or a service you set, and AI cleanup sends dictated text to Claude.
- "Copy diagnostics" in Settings builds a text for bug reports with versions, system facts, tool health and recent errors, and leaves out files, titles, prompts and chats. Read it before you paste it.

## Known limits

- Windows and Apple Silicon have not been tested on real machines by the maintainers. Linux is not supported.
- The Library page shows voices only; images, logos, music and video in the library come later.
- Several platform limits (for example title lengths, Reel and Ad durations) are marked unverified in the app and the specs.
- Builds are not code-signed or notarised yet (macOS builds are ad-hoc signed); see `docs/RELEASE-CHECKLIST.md`.

## Contributing

See `CONTRIBUTING.md` and `CODE_OF_CONDUCT.md`. Security problems go through private reporting, see `SECURITY.md`. Bugs go through the issue template and ask for the diagnostics text.

## Licence

Apache License 2.0, see `LICENSE`. Third-party software and credits are in `NOTICE` and `docs/THIRD-PARTY.md`. Downloaded programs such as ffmpeg and the speech runtime are separate programs under their own licences and are not part of this repository.

The brand assets under `docs/brand/` and their fonts are not covered by that statement; their licence is still to be decided by the owner.
