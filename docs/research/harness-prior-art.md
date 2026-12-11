# Harness prior art (checked 2026-12-10)

Licence rule: ADR 0005/0015 — no GPL/AGPL linked or bundled; non-commercial not shipped; Remotion excluded.

| Project | Licence | Verdict |
|---|---|---|
| winfunc/opcode | AGPL-3.0 | Excluded; ideas only |
| siteboon/claudecodeui | AGPL-3.0+ | Excluded; ideas only |
| stravu/crystal | MIT | Deprecated Feb 2026; ideas |
| Nimbalyst/nimbalyst | MIT, Electron | Closest; mine session management |
| modelcontextprotocol/typescript-sdk | MIT/Apache-2.0 | In use; v2 split on main, v1.x branch |
| heygen-com/hyperframes | Apache-2.0 | Video render (already chosen) |
| mcpware/logoloom | MIT | Local SVG logo MCP; adapt |
| leejet/stable-diffusion.cpp | MIT | Optional local raster; weights licences unchecked |
| vercel/satori, thx/resvg-js | MPL-2.0 | File-level copyleft; review |
| lovell/sharp | Apache-2.0 | Verify libvips licence |
| microsoft/playwright | Apache-2.0 | Screenshots; browsers downloaded |

Claude CLI: `--mcp-config`, `--strict-mcp-config`, `--allowedTools mcp__<server>__*`, stream-json. No in-process flag; current HTTP MCP bridge works.
Unverified: Hyperframes programmatic API, satori/resvg MPL impact, libvips licence, model-weight licences.
