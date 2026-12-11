"""Motionwright speech sidecar (ADR 0017). Runs as its own process; the app only talks JSON over stdin/stdout.

Commands:
  speak       {"modelDir", "voice", "units": [{"text","speed","pauseAfter"}], "out"} -> {"seconds", "units": [{"start","end"}]}
  transcribe  {"modelDir", "audio"}                         -> {"words": [{"text","start","end"}]}
"""
import json
import sys
import wave


def write_wav(path, samples, rate):
    import numpy as np

    pcm = (np.clip(samples, -1.0, 1.0) * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(pcm.tobytes())


def trim_edges(audio, rate, threshold=0.01, keep=0.015):
    """Cuts the model's own silence before and after speech (keeps 15 ms), so pauses are exactly as planned."""
    import numpy as np

    loud = np.flatnonzero(np.abs(audio) >= threshold)
    if loud.size == 0:
        return audio
    margin = int(rate * keep)
    return audio[max(0, loud[0] - margin) : min(len(audio), loud[-1] + 1 + margin)]


def speak(req):
    """Speaks the planned units (delivery.ts decides text, speed and pause); returns when each one is spoken."""
    import numpy as np
    from kokoro_onnx import Kokoro

    kokoro = Kokoro(req["modelDir"] + "/kokoro-v1.0.int8.onnx", req["modelDir"] + "/voices-v1.0.bin")
    chunks, spans, clock, rate = [], [], 0.0, 24000
    for unit in req["units"]:
        audio, rate = kokoro.create(
            unit["text"], voice=req["voice"], speed=float(unit["speed"]), lang="en-us", sentence_pause=0.0, clause_pause=0.0
        )
        audio = trim_edges(np.asarray(audio, dtype="float32"), rate)
        seconds = len(audio) / rate
        spans.append({"start": round(clock, 3), "end": round(clock + seconds, 3)})
        gap = np.zeros(int(rate * float(unit["pauseAfter"])), dtype="float32")
        chunks += [audio.astype("float32"), gap]
        clock += seconds + float(unit["pauseAfter"])
    if not chunks:
        raise ValueError("The script has no words to speak")
    write_wav(req["out"], np.concatenate(chunks), rate)
    return {"seconds": round(clock - float(req["units"][-1]["pauseAfter"]), 3), "units": spans}


def transcribe(req):
    from faster_whisper import WhisperModel

    model = WhisperModel(req["modelDir"], device="cpu", compute_type="int8")
    segments, _ = model.transcribe(req["audio"], word_timestamps=True, language="en", vad_filter=False)
    words = [
        {"text": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3)}
        for seg in segments
        for w in (seg.words or [])
        if w.word.strip()
    ]
    return {"words": words}


COMMANDS = {"speak": speak, "transcribe": transcribe}

if __name__ == "__main__":
    try:
        result = COMMANDS[sys.argv[1]](json.loads(sys.stdin.read()))
        sys.stdout.write(json.dumps(result))
    except Exception as error:  # reported as one line, never a traceback dump
        sys.stderr.write(f"{type(error).__name__}: {error}")
        sys.exit(1)
