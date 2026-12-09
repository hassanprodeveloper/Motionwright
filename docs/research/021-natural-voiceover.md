# Spec 021 research: why narration sounds read, and which engine

Run 2026-12-09 on the dev machine (Intel i9-9980HK, macOS, CPU only). Numbers are a PROXY for naturalness; a human listening test is still owed.

## Diagnosis of the current pipeline (from the code)

`src/main/audio/sidecar/speech.py` (before spec 021): splits the script at `. ! ?`, calls `kokoro.create(sentence, voice, speed=1, lang="en-us")` once per sentence, joins with a fixed 0.25 s gap, writes 24 kHz mono WAV. No clause chunking, one fixed speed for every line, one fixed gap, no post-processing. `narration.ts` always passes `speed: 1`. The agent prompt only says "Write the script with the scenes in mind", so scripts come out as written prose.

Kokoro (kokoro-onnx 0.6.1) picks one style vector per utterance by phoneme count (`voice[len(tokens)-1]`) and has no emotion tags, so long written sentences are rendered with one flat contour. Prosody has to come from the text (short, conversational lines, punctuation) and from how we chunk, pace and pause.

## Baseline measurement (typical 30 s written-style script, `af_heart`)

Script: 6 formal sentences ("Introducing Aurora, the project management platform designed for modern teams. ..."). Tool: Praat via parselmouth (`measure.py`, scratchpad, not in repo).

| Metric                                         | Baseline                                         |
| ---------------------------------------------- | ------------------------------------------------ |
| Duration                                       | 35.2 s                                           |
| F0 median / SD (semitones)                     | 188 Hz / 3.71                                    |
| F0 range p5-p95 (semitones)                    | 9.66                                             |
| Pauses >= 120 ms                               | 14, total 4.8 s, only 200/300/400 ms (SD 0.07 s) |
| Speaking-rate CV (syllable peaks, 2 s windows) | 0.116                                            |
| Loudness SD                                    | 6.6 dB                                           |

Reading: pauses are almost uniform (SD 70 ms) and rate barely moves (CV 0.12). Pitch is not totally flat, but the rhythm is metronomic, which is what "reading a list" sounds like.

## Engine candidates (facts checked 2026-12-09 on GitHub, Hugging Face and PyPI)

| Candidate                    | Licence                           | Size                | Controls                        | Local CPU, 3 platforms                                                                               | Verdict                          |
| ---------------------------- | --------------------------------- | ------------------- | ------------------------------- | ---------------------------------------------------------------------------------------------------- | -------------------------------- |
| Kokoro-82M (current)         | Apache-2.0                        | 120 MB              | speed, voice blend, punctuation | runs now                                                                                             | keep; improve how we drive it    |
| Chatterbox (500M/Turbo/Nano) | MIT                               | 3 to 5 GB           | exaggeration, `[laugh]` tags    | needs PyTorch or the 5 GB ONNX export; repo says "retired research, no longer maintained" (Aug 2026) | not chosen                       |
| Orpheus-TTS 3B               | Apache-2.0                        | GB class (3B Llama) | emotion tags                    | LLM decoding; no realistic CPU realtime on Intel                                                     | not chosen                       |
| Dia 1.6B, Sesame CSM 1B      | Apache-2.0                        | 19 GB repos         | dialogue, nonverbal             | PyTorch, GPU class                                                                                   | not chosen                       |
| F5-TTS                       | MIT code (weights CC-BY-NC)       | GB                  | cloning                         | PyTorch; non-commercial weights                                                                      | not chosen                       |
| Piper 1                      | GPL-3.0 (embeds espeak-ng)        | 20 to 100 MB voices | length scale, noise             | OK, but flat and per-voice licences                                                                  | not chosen                       |
| Supertonic 2                 | OpenRAIL, repo archived           | 270 MB              | speed                           | ONNX                                                                                                 | not chosen                       |
| NeuTTS Nano                  | NeuTTS Open License 1.0 (not OSI) | 190 MB              | cloning                         | llama.cpp                                                                                            | licence unclear, stop (ADR 0018) |

Decisive fact: PyTorch publishes no macOS x86_64 wheels after 2.2.2 (PyPI check, cp311). Every PyTorch based engine above therefore cannot run on the Intel Macs ADR 0017 verified, and the app supports them. The remaining ONNX route (Chatterbox ONNX, 5 GB, retired) was not run: too large for a default module, and unmaintained.

Not tested (stated openly): none of the heavy engines was run here; the table is from licence, size and wheel facts, not listening.

## Choice

Keep Kokoro behind the existing `Voice` port. Add an engine-independent delivery layer: a "speakable" script (written for the ear, per-line delivery and pause cues) plus a deterministic planner that chunks at clauses, sets per-line speed and varied pauses. A future expressive engine can be added as another module behind the same port, using the same `lines` input.

## After (same tool, same voice `af_heart`, 2026-12-09)

Samples: `old.wav` (baseline), `new.wav` (a script written for the ear, 9 lines with delivery and pause cues), `old_script_new_pacing.wav` (the OLD script through the new planner: what a refresh does to existing videos). Folder: scratchpad `voice/`.

| Metric                      | old.wav    | old script, new pacing | new.wav (ear script)  |
| --------------------------- | ---------- | ---------------------- | --------------------- |
| Duration                    | 35.2 s     | 35.5 s                 | 25.6 s (shorter text) |
| F0 SD (semitones)           | 3.71       | 3.66                   | 4.34                  |
| F0 range p5-p95             | 9.66       | 9.47                   | 10.96                 |
| Pause SD / distinct lengths | 0.07 s / 3 | 0.14 s / 5             | 0.21 s / 8            |
| Rate CV                     | 0.116      | 0.151                  | 0.205                 |

Reading, honestly: pacing and pauses alone (middle column) vary rhythm but do not move pitch. Most of the gain comes from the script itself (right column): short lines, questions, per-line delivery. Kokoro cannot be told to emphasise a word; pitch variation is what the text and the model give.

Real existing video (`0830cadd`, 8 s, 3 short lines, narration only), original v1 against the refreshed v2 (audio extracted from the rendered mp4): F0 SD 4.52 to 3.69, F0 range 18.6 to 8.9 (the old range likely includes pitch tracker octave jumps on a 6 s clip), rate CV 0.27 to 0.37, pauses 0.2 s to 0.4 s. On a clip this short the numbers are noise-level: only the pause and rate rows are trustworthy. The refresh keeps the length (6.39 s against 6.36 s) so scenes still line up.

Caption sync on v2: cue starts 0.0, 2.20, 4.98 against energy onsets 0.01, 2.19, 5.01 (before anchoring the second cue started at 2.64, 0.45 s late, the transcriber's usual error after a pause).

Not measured: any human judgement. These numbers are a proxy; a listening test is still needed.
