# Copyright 2026 Motionwright contributors
# SPDX-License-Identifier: Apache-2.0
"""Motionwright voice-engine sidecar (ADR 0017, spec 038). Runs as its own process, fully offline.

Reads ONE JSON request on stdin:
  {"reference": wav path, "weightsDir": dir, "outDir": dir, "seed": int, "takes": int,
   "lines": [{"id", "text", "exaggeration"?, "cfgWeight"?}], "device"?: "cuda"|"mps"|"cpu", "allowMps"?: bool (mps only after cuda, Apple silicon),
   "threads"?: int (CPU threads the engine may use, spec 047), "resume"?: bool (reuse takes already on disk)}
Prints one JSON object per line on stdout; everything else goes to stderr:
  {"event":"loaded","device"} {"event":"take","lineId","take","file","seconds","reused"?} {"event":"done"}
  {"event":"error","code":"reference_missing"|"weights_missing"|"failed","message"}
Take n (from 1) of every line uses torch.manual_seed(seed + n) and is written to <outDir>/<lineId>_t<n>.wav.
"""
import json
import os
import sys
import wave

# Never touch the network: the weights are local and pinned (ADR 0017).
os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["TRANSFORMERS_OFFLINE"] = "1"

EVENTS = sys.stdout  # stray prints from libraries must not corrupt the event stream
sys.stdout = sys.stderr
WEIGHTS = ["ve.safetensors", "t3_cfg.safetensors", "s3gen.safetensors", "tokenizer.json"]


def emit(**event):
    EVENTS.write(json.dumps(event) + "\n")
    EVENTS.flush()


class Failure(Exception):
    def __init__(self, code, message):
        super().__init__(message)
        self.code = code


def pick_device(torch, wanted, allow_mps):
    if wanted:
        return wanted
    if torch.cuda.is_available():
        return "cuda"
    if allow_mps and getattr(torch.backends, "mps", None) and torch.backends.mps.is_available():
        return "mps"
    return "cpu"


def write_wav(path, samples, rate):
    import numpy as np

    pcm = (np.clip(samples, -1.0, 1.0) * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(pcm.tobytes())


def wav_seconds(path):
    with wave.open(path, "rb") as w:
        return w.getnframes() / float(w.getframerate())


def check(req):
    if not os.path.isfile(req["reference"]):
        raise Failure("reference_missing", "The reference voice file is missing: " + req["reference"])
    missing = [n for n in WEIGHTS if not os.path.isfile(os.path.join(req["weightsDir"], n))]
    if missing:
        raise Failure("weights_missing", "The voice engine weights are incomplete, missing: " + ", ".join(missing))


def run(req):
    check(req)
    import torch
    from chatterbox.tts import ChatterboxTTS

    if hasattr(os, "nice"):
        try:
            os.nice(10)  # low priority so the app stays smooth (spec 047)
        except OSError:
            pass
    if req.get("threads"):
        torch.set_num_threads(max(1, int(req["threads"])))
    device = pick_device(torch, req.get("device"), bool(req.get("allowMps")))
    model = ChatterboxTTS.from_local(req["weightsDir"], device)
    emit(event="loaded", device=device)
    for line in req["lines"]:
        for take in range(1, int(req["takes"]) + 1):
            done = os.path.join(req["outDir"], "%s_t%d.wav" % (line["id"], take))
            if req.get("resume") and os.path.isfile(done):
                emit(event="take", lineId=line["id"], take=take, file=done, seconds=round(wav_seconds(done), 3), reused=True)
                continue
            torch.manual_seed(int(req["seed"]) + take)
            kwargs = {"audio_prompt_path": req["reference"]}
            if line.get("exaggeration") is not None:
                kwargs["exaggeration"] = float(line["exaggeration"])
            if line.get("cfgWeight") is not None:
                kwargs["cfg_weight"] = float(line["cfgWeight"])
            audio = model.generate(line["text"], **kwargs)
            samples = audio.detach().cpu().numpy().reshape(-1)  # mono
            final = os.path.join(req["outDir"], "%s_t%d.wav" % (line["id"], take))
            write_wav(final + ".part", samples, int(model.sr))
            os.replace(final + ".part", final)
            emit(event="take", lineId=line["id"], take=take, file=final, seconds=round(len(samples) / model.sr, 3))
    emit(event="done")


if __name__ == "__main__":
    try:
        run(json.loads(sys.stdin.read()))
    except Failure as failure:
        emit(event="error", code=failure.code, message=str(failure))
        sys.exit(1)
    except Exception as error:  # one line, never a traceback dump
        sys.stderr.write("%s: %s\n" % (type(error).__name__, error))
        emit(event="error", code="failed", message="%s: %s" % (type(error).__name__, error))
        sys.exit(1)
