"""Put a whole recording of a film's text, for example from Suno, in the place of the generated voice.

    uv run --no-project --with faster-whisper --with numpy \
        python -X utf8 tools/recording.py <film> <part 1> [<part 2> ...] [--language=en] [--compare] [--lines name,name] [--voice=warm]

The parts are WAV or MP3 files in the order of speech.txt, each with any number of units, or one
file with all of them. One recording keeps the voice the same. The
recording is cut between the units at the quietest place, and out/<film>/takes.json gets the cuts
with the planned pauses and the time of every word, so that the pictures follow it.
Changed, missing and added words are listed. Added words between two units fall out with the cut
and are named.
--compare takes each file as a whole recording of its own, reports on all of them and leaves takes.json alone.
--lines takes only these lines from the recording and keeps the rest of takes.json, for sentences spoken again later.
"""
import argparse
import difflib
import json
import subprocess
import sys
import wave
from itertools import pairwise

import listen as listener
import numpy as np
from film import ROOT, units

SR = 48000


def decode(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32)


def save(path, x):
    with wave.open(str(path), "wb") as f:
        f.setnchannels(1), f.setsampwidth(2), f.setframerate(SR)
        f.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def quietest(x, a, b):
    """The quietest moment between two times, in seconds."""
    step, width = SR // 100, SR // 25
    spots = range(int(max(0, a) * SR), max(int(max(0, a) * SR) + 1, int(b * SR) - width), step)
    return (min(spots, key=lambda i: float(np.sum(x[i : i + width] ** 2))) + width / 2) / SR


def differences(want, heard):
    rows = []
    for kind, a, b, c, d in difflib.SequenceMatcher(None, want, heard, autojunk=False).get_opcodes():
        if kind != "equal":
            rows.append(f"„{' '.join(want[a:b]) or '-'}“ heard as „{' '.join(heard[c:d]) or '-'}“")
    return rows


def main():
    args = options()
    model, out, text = listener.load_model(), ROOT / "out" / args.film, list(units(args.film))
    if args.lines:
        again = args.lines.split(",")
        if unknown := set(again) - {key for key, _, _ in text}:
            sys.exit(f"no such line: {', '.join(sorted(unknown))}")
        order, text = [key for key, _, _ in text], [row for row in text if row[0] in again]
        old = json.loads((out / "takes.json").read_text(encoding="utf-8"))
    if args.compare:
        for n, part in enumerate(args.parts, 1):
            print(f"\n{n}  {part}")
            cut([part], text, model, args, out / "compare" / str(n))
        print("\nnothing was taken over, call again with the one to keep")
        return
    faults = cut(args.parts, text, model, args, out)
    if args.lines:
        both = old | json.loads((out / "takes.json").read_text(encoding="utf-8"))
        (out / "takes.json").write_text(json.dumps({key: both[key] for key in order if key in both}, ensure_ascii=False, indent=1), encoding="utf-8")
    if faults:
        sys.exit("speak again or accept knowingly:\n  " + "\n  ".join(faults))


def options():
    cli = argparse.ArgumentParser()
    cli.add_argument("film")
    cli.add_argument("parts", nargs="+")
    cli.add_argument("--language", default="de", help="spoken language of the recording")
    cli.add_argument("--voice", default="clear", help="filter of studio/sound.py that fits the voice, clear or warm")
    cli.add_argument("--compare", action="store_true", help="report on several whole recordings of the same text")
    cli.add_argument("--lines", help="take only these lines, separated by commas, and keep the others")
    return cli.parse_args()


def cut(parts, text, model, args, out):
    """Cut one recording into the units of the text, write out/takes.json and return what is wrong with it."""
    folder = out / "recording"
    folder.mkdir(parents=True, exist_ok=True)

    x = np.concatenate([np.concatenate([decode(p), np.zeros(SR, np.float32)]) for p in parts])
    want = [(k, w) for k, _, t in text for w in listener.words(t)]
    small = np.interp(np.arange(0, len(x), SR / 16000), np.arange(len(x)), np.convolve(x, np.ones(3) / 3, "same")).astype(np.float32)
    heard = listener.tokens(listener.transcribe(model, small, args.language))
    plain = [w for w, _, _ in heard]
    match = difflib.SequenceMatcher(None, [w for _, w in want], plain, autojunk=False)
    place = {a + i: b + i for a, b, n in match.get_matching_blocks() for i in range(n)}

    chosen, faults, first, last, pauses, used = {}, [], 0, -1, [], set()
    for key, pause, spoken in text:
        words = listener.words(spoken)
        spots = [i for i in range(first, first + len(words)) if i in place]
        found = [place[i] for i in spots]
        first += len(words)
        following = min((place[i] for i in place if i >= first), default=len(heard))
        if len(found) < len(words) / 2:
            faults.append(f"{key}: not found in the recording")
            continue
        a, b = found[0], found[-1]
        # up to three changed words at the edge still belong to the unit
        a = max(a - min(3, spots[0] - first + len(words)), last + 1)
        b = min(b + min(3, first - 1 - spots[-1]), following - 1)
        # a changed last word may be heard as two, so what follows without a pause belongs to it
        while spots[-1] < first - 1 and b + 1 < following and heard[b + 1][1] - heard[b][2] < 0.25:
            b += 1
        start = quietest(x, heard[a - 1][2] - 0.1 if a else 0, heard[a][1] + 0.05)
        after = heard[b + 1][1] + 0.05 if b + 1 < len(heard) else len(x) / SR
        end = quietest(x, heard[b][2] - 0.05, min(after, heard[b][2] + 1.5))
        last = b
        piece = x[int(start * SR) : int(end * SR)]
        used.update(range(a, b + 1))
        save(folder / f"{key}.wav", piece)
        said = [(w, s - start, e - start) for w, s, e in heard[a : b + 1]]
        # silence at the edges goes, because the film sets its own pauses; the times of the words limit
        # the cut where music keeps the level up
        opens, closes = (float(v) for v in listener.bounds(piece, SR))
        score = difflib.SequenceMatcher(None, words, plain[a : b + 1], autojunk=False).ratio()
        chosen[key] = {"file": f"{key}.wav", "folder": "recording", "score": round(score, 3), "start": round(max(opens, said[0][1] - 0.3), 3),
                       "end": round(min(closes, said[-1][2] + 0.4), 3), "heard": " ".join(plain[a : b + 1]), "pause": pause, "text": spoken, "voice": args.voice, "words": []}
        # recognition stretches a first word into the silence before it
        chosen[key]["words"] = [[w, max(s, chosen[key]["start"]), e] for w, s, e in listener.align(words, said)]
        rows = differences(words, plain[a : b + 1])
        length = chosen[key]["end"] - chosen[key]["start"]
        print(f"{key:9} {start:6.1f} to {end:6.1f} s  {len(words) / length * 60:4.0f} words a minute  {score:.2f}  {'; '.join(rows)}")
        pauses += [f"{key}: {s - e:.1f} s of silence before „{w}“" for (_, _, e), (w, s, _) in pairwise(said) if s - e > 1.5]
        if score < 0.9:
            faults.append(f"{key}: {'; '.join(rows)}")
    (out / "takes.json").write_text(json.dumps(chosen, ensure_ascii=False, indent=1), encoding="utf-8")
    left = [w for i, w in enumerate(plain) if i not in used]
    if left and not args.lines:
        print("left out, because it is not in the text:", " ".join(left))
    frames = x[: len(x) // 2400 * 2400].reshape(-1, 2400)
    levels = np.sort(20 * np.log10(np.sqrt(np.mean(frames**2, axis=1)) + 1e-9))
    floor = levels[len(levels) // 2] - levels[len(levels) // 12]
    print(f"the pauses are {floor:.0f} dB below the voice" + (", which hints at music" if floor < 20 else ""))
    print("total", round(sum(t["end"] - t["start"] + t["pause"] for t in chosen.values()), 1), "s")
    for row in pauses:
        print("long pause,", row)
    return faults


if __name__ == "__main__":
    main()
