# Architecture decisions

One file per decision. Numbered in the order they were made. To change a decision, add a new ADR that supersedes the old one and mark the old one "Superseded by NNNN". Do not rewrite history.

Format: Context, Decision, Consequences, with a status line.

| #    | Decision                                                                                                        | Status                                        |
| ---- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| 0001 | [Code first, model second](0001-code-first-model-second.md)                                                     | Accepted                                      |
| 0002 | [Local-first data](0002-local-first-data.md)                                                                    | Accepted                                      |
| 0003 | [Modular capabilities and adapters](0003-modular-capabilities-and-adapters.md)                                  | Accepted                                      |
| 0004 | [Drive the user's own Claude CLI](0004-drive-the-users-own-claude-cli.md)                                       | Accepted (owner decision, see note)           |
| 0005 | [Licensing policy](0005-licensing-policy.md)                                                                    | Accepted                                      |
| 0006 | [Platforms and hardware](0006-platforms-and-hardware.md)                                                        | Accepted                                      |
| 0007 | [Preset voices only; cloning deferred](0007-preset-voices-no-cloning-in-v1.md)                                  | Accepted, partly superseded by 0021           |
| 0008 | [Render from HTML, not image models](0008-html-rendered-output.md)                                              | Accepted                                      |
| 0009 | [User owns and manages their data](0009-user-owns-and-manages-data.md)                                          | Accepted                                      |
| 0010 | [One generation, one output, many versions](0010-one-generation-one-output-many-versions.md)                    | Accepted                                      |
| 0011 | [Agent harness: scope, context, app tools](0011-agent-harness.md)                                               | Accepted                                      |
| 0012 | [Web research on by default](0012-web-research-on-by-default.md)                                                | Accepted, amends 0002                         |
| 0013 | [Voice and music libraries](0013-voice-and-music-libraries.md)                                                  | Accepted, amends 0007; voices amended by 0021 |
| 0014 | [Design brief](0014-design-brief.md)                                                                            | Accepted                                      |
| 0015 | [ffmpeg runs as a separate, downloaded program](0015-ffmpeg-as-a-separate-downloaded-program.md)                | Accepted, amends 0005                         |
| 0016 | [A read-only `app-media://` protocol plays videos](0016-app-media-protocol-for-playback.md)                     | Accepted                                      |
| 0017 | [The speech runtime is a separate, downloaded program](0017-speech-runtime-as-a-separate-downloaded-program.md) | Accepted, amends 0005                         |
| 0018 | [Integrate open source before building](0018-integrate-open-source-before-building.md)                          | Accepted                                      |
| 0019 | [App licence: Apache-2.0](0019-app-licence.md)                                                                  | Accepted (delegated; owner to confirm)        |
| 0020 | [The microphone is allowed for the app's own page only](0020-microphone-access.md)                              | Accepted                                      |
| 0021 | [Voice samples and cloned voiceover](0021-voice-samples-and-cloned-voiceover.md)                                | Accepted, amends 0007 and 0013                |
