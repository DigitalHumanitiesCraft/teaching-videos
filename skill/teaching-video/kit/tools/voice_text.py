"""Write the text a voice generator gets, with terms spelled as they are spoken.

    python -X utf8 tools/voice_text.py <film>[-de] <line> [<line> ...]

The lines are the names in speech.txt with which a new paragraph begins. The result is <film>/elevenlabs.txt or
elevenlabs.de.txt. The spellings stand in tools/spoken.json, for every language and for single ones, and hold for whole words. A longer
term wins over a shorter one. Quotation marks fall out, because a voice may stop at them.
"""
import json
import re
import sys
from pathlib import Path

from film import speech, units

if len(sys.argv) < 3:
    sys.exit(__doc__)
film, breaks = sys.argv[1], set(sys.argv[2:])
source, lines = speech(film), list(units(film))
if unknown := breaks - {key for key, _, _ in lines}:
    sys.exit(f"no such line: {', '.join(sorted(unknown))}")
spellings = json.loads(Path(__file__).with_name("spoken.json").read_text(encoding="utf-8"))
spoken = spellings["every language"] | spellings.get(source.stem.partition(".")[2], {})
terms = re.compile(r"(?<!\w)(" + "|".join(re.escape(t) for t in sorted(spoken, key=len, reverse=True)) + r")(?!\w)")
text = ""
for key, _, line in lines:
    text += ("\n\n" if key in breaks else " ") + terms.sub(lambda m: spoken[m.group(0)], re.sub("[„“”\"]", "", line))
out = source.with_name(source.name.replace("speech", "elevenlabs"))
out.write_text(text.strip() + "\n", encoding="utf-8", newline="\n")
print(f"{len(text.strip())} characters -> {out}\n\n{text.strip()}")
