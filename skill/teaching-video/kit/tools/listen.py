"""What is said in a recording, word by word, compared with the text of the film."""
import difflib
import json
import os
import re
import sys
from pathlib import Path

import ctranslate2
import numpy as np
from faster_whisper import WhisperModel
from huggingface_hub.errors import LocalEntryNotFoundError

SR = 16000
MODEL = "mobiuslabsgmbh/faster-whisper-large-v3-turbo"
# Words the recognition writes differently, `same`, or splits, `join`. Add the names and terms of a new film here.
ALIASES = json.loads((Path(__file__).parent / "aliases.json").read_text(encoding="utf-8"))
SAME, JOIN = ALIASES["same"], ALIASES["join"]


def tokens(heard):
    """Comparable words with their times, from (text, start, end)."""
    row = [(w, start, end) for text, start, end in heard for w in re.findall(r"\w+", text.replace("-", " ").lower())]
    for apart, joined in JOIN.items():
        parts = apart.split()
        i = 0
        while i + len(parts) <= len(row):
            if [w for w, _, _ in row[i : i + len(parts)]] == parts:
                row[i : i + len(parts)] = [(joined, row[i][1], row[i + len(parts) - 1][2])]
            i += 1
    return [(SAME.get(w, w), start, end) for w, start, end in row]


def words(text):
    return [w for w, _, _ in tokens([(text, 0, 0)])]


def align(want, heard):
    """Times for every wanted word. A word that was not heard gets a place between its neighbours."""
    match = difflib.SequenceMatcher(None, want, [w for w, _, _ in heard], autojunk=False)
    found = {a + i: heard[b + i][1:] for a, b, n in match.get_matching_blocks() for i in range(n)}
    known = sorted(found)
    if not known:
        return []
    placed = []
    for i, word in enumerate(want):
        if i in found:
            placed.append([word, *found[i]])
            continue
        before = max((k for k in known if k < i), default=None)
        after = min((k for k in known if k > i), default=None)
        a = found[before][1] if before is not None else found[after][0]
        b = found[after][0] if after is not None else found[before][1]
        gap = (after if after is not None else len(want)) - (before if before is not None else -1)
        at = a + (b - a) * (i - (before if before is not None else -1)) / gap
        placed.append([word, at, at])
    return [[w, round(float(a), 3), round(float(b), 3)] for w, a, b in placed]


def load_model():
    """The speech recognition, on an NVIDIA card if there is one. It is only fetched when the user allows it with DOWNLOAD=1."""
    fetch = os.environ.get("DOWNLOAD") == "1"
    for device, kind in (("cuda", "float16"), ("cpu", "int8")):
        if device == "cuda" and not ctranslate2.get_cuda_device_count():
            continue
        try:
            return WhisperModel(MODEL, device=device, compute_type=kind, local_files_only=not fetch)
        except LocalEntryNotFoundError:
            sys.exit(f"The speech recognition {MODEL} is not on this computer. It has about 1.6 GB and comes from Hugging Face. Set DOWNLOAD=1 to fetch it once.")


def transcribe(model, x, language="de"):
    parts = model.transcribe(x, language=language, beam_size=5, word_timestamps=True, condition_on_previous_text=False)[0]
    return [(w.word.strip(), float(w.start), float(w.end)) for s in parts for w in s.words]


def bounds(x, rate=SR):
    """Where the voice begins and ends, with a little air on both sides."""
    n = rate // 100
    level = np.sqrt(np.mean(x[: len(x) // n * n].reshape(-1, n) ** 2, axis=1))
    loud = np.flatnonzero(level > 0.03 * level.max())
    return max(0, loud[0] * n / rate - 0.05), min(len(x) / rate, (loud[-1] + 1) * n / rate + 0.12)
