"""Sound of a film: the voice once it is recorded, soft clicks and keys at the times of the picture, and music or a quiet ground.

python studio/sound.py <film> [<folder>]   reads out/<film>/events.json and takes.json, writes out/<film>/sound.wav

A film names its music in film.js, music: 'typewriter' for music/typewriter.mp3. MUSIC in the environment tries another file. Its beginning is
heard in the title and its end in the credits, and nothing under the explanation. Without one, a quiet ground made here lies below the film.
"""
import json
import os
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

SR = 48000
ROOT = Path(__file__).parents[1]
LOUD = -16.0  # LUFS of the voice, so that a phone speaker is loud enough
MUSIC = -6.0  # music in title and credits against the voice in dB
# Every voice has a filter of its own, named by `voice` in takes.json. The first clears a dull voice: only rumble lies below 75 Hz, less at 280 Hz
# takes away the dull tone, more at 3.2 kHz makes the consonants clear. `warm` softens a metallic one: more body at 190 Hz, less of the small
# room at 400 Hz, less edge at 2.4 kHz and in the S sounds at 6.1 kHz.
VOICES = {
    "clear": "highpass=f=75:poles=2,equalizer=f=280:t=q:w=1:g=-2,equalizer=f=3200:t=q:w=0.9:g=2.5,treble=g=1.5:f=9000,acompressor=threshold=-24dB:ratio=2:attack=8:release=140:knee=6,deesser=i=0.15",
    "warm": "highpass=f=70:poles=2,equalizer=f=190:t=q:w=0.8:g=4.5,equalizer=f=400:t=q:w=1.2:g=-5,equalizer=f=2400:t=q:w=1:g=-4.5,equalizer=f=6100:t=q:w=2:g=-7,treble=g=-1.5:f=9000,acompressor=threshold=-26dB:ratio=2:attack=12:release=160:knee=6",
}
out = ROOT / "out" / sys.argv[1]
plan = json.loads((out / "events.json").read_text(encoding="utf-8"))
n = int(plan["end"] * SR)
rng = np.random.default_rng(5)
mix = np.zeros((n, 2))
takes = out / "takes.json"
voiced = plan.get("voiced", True) and takes.exists()
named = re.search(r"\bmusic: '([\w-]+)'", (ROOT / (sys.argv[2] if len(sys.argv) > 2 else sys.argv[1]) / "film.js").read_text(encoding="utf-8"))
music = Path(os.environ.get("MUSIC") or ROOT / "music" / f"{named[1]}.mp3") if named or os.environ.get("MUSIC") else None


def strike(x, near, reach=0.6):
    """The strongest attack around a place, so that a piece entered in the middle begins on a beat."""
    step = int(0.01 * SR)
    a, b = max(0, near - int(reach * SR)), min(len(x), near + int(reach * SR))
    power = np.array([np.mean(x[i : i + step] ** 2) for i in range(a, b - step, step)])
    return a + int(np.argmax(np.diff(np.log(power + 1e-7)))) * step


def ffmpeg(*args, data=None):
    return subprocess.run(["ffmpeg", "-hide_banner", "-nostats", *map(str, args)], input=data, check=True, capture_output=True)


def decode(*args, channels=1, data=None):
    return np.frombuffer(ffmpeg("-v", "error", *args, "-ac", channels, "-ar", SR, "-f", "f32le", "-", data=data).stdout, np.float32).astype(float)


def loudness(x):
    x = np.repeat(x[:, None], 2, 1) if x.ndim == 1 else x  # as heard, one voice from two channels
    said = ffmpeg("-f", "f32le", "-ar", SR, "-ac", 2, "-i", "-", "-af", "ebur128", "-f", "null", "-", data=x.astype(np.float32).tobytes()).stderr.decode("utf-8", "replace")
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", said)[-1])


def raised(x, target):
    return x * 10 ** ((target - loudness(x)) / 20)


def band(x, f, kind="band"):
    return sosfilt(butter(2, f, kind, fs=SR, output="sos"), x, axis=0)


def put(x, at, gain):
    i = int(at * SR)
    if 0 <= i < n:
        x = (np.repeat(x[:, None], 2, 1) if x.ndim == 1 else x)[: n - i]
        mix[i : i + len(x)] += x * gain


def tick(low, high, decay, length=0.09):
    t = np.arange(int(length * SR)) / SR
    x = band(rng.normal(size=len(t)), [low, high]) * np.exp(-t * decay)
    return x / np.abs(x).max()


def bell(notes, length=2.6):
    t = np.arange(int(length * SR)) / SR
    x = sum(np.sin(2 * np.pi * 440 * 2 ** ((m - 69) / 12) * t) * np.exp(-t * 2.2) for m in notes) * np.minimum(1, t / 0.01)
    return x / np.abs(x).max()


if music:
    first, last = plan["lines"][0]["start"], plan["lines"][-1]["end"]
    theme = decode("-i", music, channels=2).reshape(-1, 2)
    heard = np.flatnonzero(np.abs(theme).max(1) > 0.003)
    theme = raised(theme[heard[0] : heard[-1] + 1], LOUD + MUSIC)
    opening, ending = theme[: int((first - 0.3) * SR)].copy(), theme[strike(theme, len(theme) - int((plan["end"] - last - 1.2) * SR)) :].copy()
    out_of, into = int(1.6 * SR), int(0.01 * SR)
    opening[-out_of:] *= np.cos(np.linspace(0, np.pi / 2, out_of))[:, None]  # gone before the first word
    ending[:into] *= np.sin(np.linspace(0, np.pi / 2, into))[:, None]
    mix[: len(opening)] += opening
    mix[n - len(ending) :] += ending
else:
    t = np.arange(n) / SR
    fade = np.minimum(1, t / 2) * np.minimum(1, (plan["end"] - t) / 2.5)
    ground = np.zeros((n, 2))
    for i, notes in enumerate(([50, 57, 62, 69], [55, 59, 62, 71], [54, 59, 62, 66], [52, 59, 64, 71])):  # four chords in slow turns, above the root of the voice
        swell = np.maximum(0, np.cos(2 * np.pi * (t / 32 - i / 4))) ** 1.5
        for m in notes:
            for c in (0, 1):
                ground[:, c] += np.sin(2 * np.pi * 440 * 2 ** ((m - 69 + (0.04 if c else -0.03)) / 12) * t + m) * swell / (1 + (m - 50) / 14)
    ground = band(ground, 900, "low") / np.abs(ground).max()
    mix += ground * fade[:, None] * 0.035
make = {"click": lambda: (tick(900, 5200, 95), 0.09), "key": lambda: (tick(350, 3000, 62), 0.12), "type": lambda: (tick(700 + rng.uniform(0, 500), 4200, 105), 0.05),
        "wheel": lambda: (tick(1500, 6000, 170, 0.04), 0.03), "turn": lambda: (bell([74, 81]), 0.1), "title": lambda: (bell([62, 69, 78]), 0.1)}
for at, kind in plan["events"]:
    x, gain = make[kind]()
    put(x, at, gain)

if voiced:
    said, known = np.zeros(n), json.loads(takes.read_text(encoding="utf-8"))
    for line in plan["lines"]:
        take = known[line["id"]]
        x = decode("-i", out / take.get("folder", "speech") / take["file"])[int(take["start"] * SR) : int(take["end"] * SR)].copy()
        edge = int(0.02 * SR)
        x[:edge] *= np.linspace(0, 1, edge)
        x[-edge:] *= np.linspace(1, 0, edge)
        i = int(line["start"] * SR)
        x = x[: n - i]
        said[i : i + len(x)] += x * 0.1 / np.sqrt(np.mean(x[np.abs(x) > 0.02 * np.abs(x).max()] ** 2))
    said = decode("-f", "f32le", "-ar", SR, "-ac", 1, "-i", "-", "-af", VOICES[known[plan["lines"][0]["id"]].get("voice", "clear")], data=said.astype(np.float32).tobytes())[:n]
    mix[: len(said)] += raised(said, LOUD)[:, None]
    # A limiter for the single peaks. The rest stays as it was mixed, or pauses would become louder.
    mix = decode("-f", "f32le", "-ar", SR, "-ac", 2, "-i", "-", "-af", "alimiter=limit=0.8:attack=3:release=60:level=false", channels=2, data=mix.astype(np.float32).tobytes()).reshape(-1, 2)[:n]
wavfile.write(out / "sound.wav", SR, (mix / max(1, np.abs(mix).max() / 0.95) * 32767).astype(np.int16))
