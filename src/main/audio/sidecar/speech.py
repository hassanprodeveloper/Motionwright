"""Motionwright speech sidecar (ADR 0017). Runs as its own process; the app only talks JSON over stdin/stdout.

Commands:
  speak       {"modelDir", "voice", "speed", "text", "out"} -> {"seconds", "sentences": [{"text","start","end"}]}
  transcribe  {"modelDir", "audio"}                         -> {"words": [{"text","start","end"}]}
"""
import json
import re
import sys
import wave


def sentences_of(text):
    parts = re.split(r"(?<=[.!?])\s+", text.strip())
    return [p.strip() for p in parts if p.strip()]


def write_wav(path, samples, rate):
    import numpy as np

    pcm = (np.clip(samples, -1.0, 1.0) * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(pcm.tobytes())


def speak(req):
    import numpy as np
    from kokoro_onnx import Kokoro

    kokoro = Kokoro(req["modelDir"] + "/kokoro-v1.0.int8.onnx", req["modelDir"] + "/voices-v1.0.bin")
    pause, chunks, spans, clock, rate = 0.25, [], [], 0.0, 24000
    for sentence in sentences_of(req["text"]):
        audio, rate = kokoro.create(sentence, voice=req["voice"], speed=float(req["speed"]), lang="en-us")
        seconds = len(audio) / rate
        spans.append({"text": sentence, "start": round(clock, 3), "end": round(clock + seconds, 3)})
        gap = np.zeros(int(rate * pause), dtype="float32")
        chunks += [audio.astype("float32"), gap]
        clock += seconds + pause
    if not chunks:
        raise ValueError("The script has no words to speak")
    write_wav(req["out"], np.concatenate(chunks), rate)
    return {"seconds": round(clock - pause, 3), "sentences": spans}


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
