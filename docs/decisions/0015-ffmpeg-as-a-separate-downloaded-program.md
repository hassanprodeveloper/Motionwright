# 0015. ffmpeg runs as a separate, downloaded program

Status: Accepted · Date: 2026-12-09 · Amends 0005

## Context

ADR 0005 says GPL code is not bundled or linked. Rendering needs ffmpeg, and Hyperframes encodes H.264 with `libx264`, which only exists in GPL builds of ffmpeg. An LGPL-only build has no `libx264`, and hardware encoders are not available on every machine we support (macOS has VideoToolbox; Windows has no fallback we have verified). Choosing an LGPL build would make video rendering depend on the user's hardware.

## Decision

A narrow exception for ffmpeg only:

- Motionwright does **not** ship, bundle, link or redistribute ffmpeg. The app downloads a pinned upstream build at the user's request during setup (ADR 0006) and runs it as a **separate process** through its command line.
- Our own code stays under the permissive app license (ADR 0005, point 7). Running a separate program over a command line is aggregation, not linking.
- The ffmpeg manifest records its license (GPL-3.0-or-later), the exact build source, and the SHA-256 per OS. The Setup page shows the license and a link to the source.
- The binaries come from the `eugeneware/ffmpeg-static` release `b6.1.1` (macOS arm64, macOS x64, Windows x64). The build is GPL-3.0-or-later (`--enable-gpl --enable-version3`, includes `libx264`); the macOS x64 build is evermeet.cx's "tessus" build. If that source disappears, replace it by changing one manifest (ADR 0003).
- `NOTICE` credits ffmpeg and the build source (slice 18). The final licensing audit (slice 18) re-checks this ADR with legal advice before the first public release.

## Consequences

- H.264 rendering works the same on every supported machine.
- We depend on a third party's build host. The pinned hash protects against a changed file but not against the file being removed.
- If the project later wants an installer that includes ffmpeg, this ADR does not cover it. That needs its own decision, because bundling would be redistribution.
- Other GPL programs are not covered by this exception.

## Note (2026-12-09): ffprobe

Hyperframes 0.10.25 needs `ffprobe` to check the rendered file and fails without it (verified by running it). `ffprobe` is part of the same FFmpeg distribution and is published in the same pinned `b6.1.1` release with the same licence and the same hash-pinned, user-initiated download, run as a separate process. It is added as its own module `ffprobe` under this ADR. No new source, licence or bundling is introduced.
