"""What the tools share: the spoken units of a film."""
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
