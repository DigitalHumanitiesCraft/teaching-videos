"""What the tools share: the spoken units of a film and their chosen takes."""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def speech(film):
    """The spoken text. tei-letter-de is the German version of tei-letter, in tei-letter/speech.de.txt."""
    if (ROOT / film).is_dir():
        return ROOT / film / "speech.txt"
    folder, _, language = film.rpartition("-")
    return ROOT / folder / f"speech.{language}.txt"


def units(film):
    for line in speech(film).read_text(encoding="utf-8").splitlines():
        if line.strip() and not line.startswith("#"):
            key, pause, text = (part.strip() for part in line.split("|", 2))
            yield key, float(pause), re.sub(r"\{[^}]+\}", "", text)  # marks for the scene are not spoken


def captions_off(path):
    """Mark the caption track of an MP4 as switched off. ffmpeg always enables the only track of a kind."""
    size = path.stat().st_size
    with path.open("r+b") as f:
        pos = 0
        while pos < size:
            f.seek(pos)
            head = f.read(16)
            length = int.from_bytes(head[:4], "big")
            if length == 1:
                length = int.from_bytes(head[8:16], "big")
            if head[4:8] == b"moov":
                break
            if length < 8:
                raise ValueError(f"unreadable box in {path}")
            pos += length
        else:
            raise ValueError(f"no moov box in {path}")
        f.seek(pos)
        moov = f.read(length)
        for part in moov.split(b"trak")[1:]:
            if b"hdlr" in part and part[part.index(b"hdlr") + 12 :][:4] in (b"sbtl", b"text"):
                at = moov.index(part) + part.index(b"tkhd") + 7
                f.seek(pos + at)
                f.write(bytes([moov[at] & ~1]))
