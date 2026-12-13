
## S4 notes

AC-5 done: `video_batch` (`src/main/tools/packs/video/batch-*.ts`).

- Mechanism: per row, the template folder is copied to `work/video/<name>/batch/<NNN>/` and a `row.js` (`window.__ROW = {...};`) is written there. The template must load it with `<script src="row.js"></script>`; the tool refuses otherwise and says how to fix it. Values are JSON, with `<`, U+2028 and U+2029 escaped; column names must be simple identifiers.
- Limits: 50 rows per call (CSV text is read up to 200 rows, then the 50 limit applies), template length checked against the target, `stage` draft (default) or final, `labelColumn` or "Row N" names each version.
- Job kind is `video.batch` (the job schema requires `<domain>.<name>`, so not `video-batch`), render lane, resumable: a row is skipped when its folder, `row.js` and render are intact. All versions are saved at the end as ONE output. Failed rows are listed by label in the summary; the job fails only when no row rendered. Progress "Rendering 3 of 12"; abort and pause stop at a row boundary.
- Not done: a real-render test (the existing real tests need MW_REAL_TOOLS and local Chrome/ffmpeg).
