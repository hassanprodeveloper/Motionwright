# Security policy

## Reporting a vulnerability

Please do not open a public issue for a security problem.

Report it privately through GitHub: open the **Security** tab of this repository, choose **Report a vulnerability**, and describe the problem. Direct link: <https://github.com/hassanprodeveloper/Motionwright/security/advisories/new>.

Please include the app version (Settings, About), your operating system, the steps to reproduce, and what an attacker could do. Do not include real credentials, personal files or other people's data.

This is a small project maintained in spare time. There is no guaranteed response time, but reports are read and acknowledged on a best-effort basis, and a fix is released before details are made public.

## Scope

In scope: the Motionwright app in this repository (Electron main and renderer code, the IPC layer, the media protocol, download and install of tools, the local MCP server used for Claude Code).

Out of scope: vulnerabilities in third-party programs that the app downloads or drives (ffmpeg, Chromium, Hyperframes, Claude Code and the speech runtime). Report those upstream.

## Supported versions

The latest release (v0.1.0, unsigned) and the latest commit on `main` are supported. Download installers only from this repository's [releases page](https://github.com/hassanprodeveloper/Motionwright/releases).

## How the app limits risk

- The renderer has no Node or Electron access; it talks to the main process through a typed, Zod-validated IPC contract (`src/shared/ipc/contract.ts`).
- Electron runs with `contextIsolation` on, `sandbox` on and `nodeIntegration` off.
- The app has no account system, no server of ours and no telemetry. It never asks for or stores Claude credentials.
- Downloaded tools are checked against pinned SHA-256 hashes in their manifests.

## Secrets

Never commit API keys, tokens or personal data. If you find one in this repository or its history, report it privately as above.
