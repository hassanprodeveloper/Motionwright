"""Motionwright speech sidecar (ADR 0017). Runs as its own process; the app only talks JSON over stdin/stdout.

Commands (voices are spoken by chatterbox.py, spec 058; this script only finds word times):
  transcribe  {"modelDir", "audio"}                         -> {"words": [{"text","start","end"}]}
"""
import json
import sys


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


COMMANDS = {"transcribe": transcribe}

if __name__ == "__main__":
    try:
        result = COMMANDS[sys.argv[1]](json.loads(sys.stdin.read()))
        sys.stdout.write(json.dumps(result))
    except Exception as error:  # reported as one line, never a traceback dump
        sys.stderr.write(f"{type(error).__name__}: {error}")
        sys.exit(1)
