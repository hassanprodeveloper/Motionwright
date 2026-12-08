# 0008. Render images and video from HTML, not image-generation models

Status: Accepted · Date: 2026-12-08

## Context

v1 produces motion-graphic videos, posters, sliders and PDF posts. Local image-diffusion models are large, slow without a GPU and poor at accurate text. Brand consistency needs exact fonts, colors and layout.

## Decision

All v1 visual output is built as HTML, CSS and JavaScript compositions and rendered by a headless browser engine:

- Video: through the Renderer capability (Hyperframes first).
- Posters, sliders and PDF posts: the same HTML approach, exported as images or PDF.

The app does not use image-diffusion or video-generation models in v1. Photographs and footage can only come from user-supplied assets.

Design quality comes from the Design guard capability (0003): deterministic lint rules and design guides run on the output before it is shown.

## Consequences

- Text is always sharp and on-brand, and outputs are reproducible and editable as source.
- The AI's job is to write and edit compositions, which is what Claude Code is good at.
- Runs on machines without a GPU.
- Photoreal or illustrated imagery is limited to what users upload. A generation-model module can be added later under 0003 if needed.
- The same composition source is reused across destination presets by changing size and layout rules in code.
